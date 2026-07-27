from typing import Any
from datetime import datetime
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.field import Field
from app.models.field_option import FieldOption
from app.models.conditional_rule import ConditionalRule
from app.models.form_submission import FormSubmission, SubmissionAnswer
from app.services.rule_engine import evaluate_rules
from app.exceptions.custom_exceptions import AppException


def submit_form(
    db: Session,
    slug: str,
    answers: dict[str, Any],
    submitted_by: int | None = None,
    ip_address: str | None = None,
    user_agent: str | None = None
) -> FormSubmission:
    """
    Submits answers for a published public form.

    Validates:
    - Form exists and is public.
    - No unknown field keys are submitted.
    - Required fields must have non-empty answers.
    - Answers for hidden fields are rejected.
    - Answers for disabled fields are rejected.
    - Numeric values are valid.
    - Dropdown/select/radio/checkbox choices match options.

    Performs transaction-safe operations and bulk-inserts answers.
    """
    # 1. Fetch public form with its version, fields, options, and rules
    form = (
        db.query(Form)
        .options(
            joinedload(Form.published_version).options(
                selectinload(FormVersion.fields).selectinload(Field.options),
                selectinload(FormVersion.rules)
            )
        )
        .filter(
            or_(Form.slug == slug, Form.share_token == slug),
            Form.is_public == True
        )
        .first()
    )

    if not form:
        raise AppException("Public Form not found", status_code=404)

    if form.is_archived:
        raise AppException("This form has been archived and cannot accept new submissions", status_code=400)

    version = form.published_version
    fields_map = {f.field_key: f for f in version.fields}

    # 2. Reject unknown field keys
    for key in answers.keys():
        if key not in fields_map:
            raise AppException(f"Unknown field key: {key}", status_code=400)

    # 3. Evaluate conditional rules using existing Rule Evaluation Engine
    rules_outcomes = evaluate_rules(db, version.id, answers) or {}

    # 4. Perform dynamic fields validations
    for f in version.fields:
        key = f.field_key
        val = answers.get(key)
        has_answer = val is not None and str(val).strip() != ""

        # A. Check hidden fields
        is_hidden = (key in rules_outcomes.get("hide", [])) and (key not in rules_outcomes.get("show", []))
        if is_hidden and has_answer:
            raise AppException(f"Cannot submit answer for hidden field: {key}", status_code=400)

        # B. Check disabled fields
        is_disabled = (key in rules_outcomes.get("disable", [])) and (key not in rules_outcomes.get("enable", []))
        if is_disabled and has_answer:
            raise AppException(f"Cannot submit answer for disabled field: {key}", status_code=400)

        # C. Check required fields
        is_required = f.is_required
        if key in rules_outcomes.get("require", []):
            is_required = True
        if key in rules_outcomes.get("optional", []):
            is_required = False

        if is_required and not is_hidden and not has_answer:
            raise AppException(f"Field '{f.label}' ({key}) is required", status_code=400)

        # D. Validate number formats
        if f.field_type == "number" and has_answer:
            try:
                float(val)
            except ValueError:
                raise AppException(f"Field '{f.label}' ({key}) must be a valid number", status_code=400)

        # E. Validate choices for dropdown / radio / select / checkbox options
        if f.field_type in {"dropdown", "select", "radio"} and has_answer:
            allowed_values = {opt.value for opt in f.options}
            val_str = str(val)
            if val_str not in allowed_values:
                raise AppException(f"Invalid option '{val_str}' for field '{f.label}'", status_code=400)

        if f.field_type == "checkbox" and has_answer:
            allowed_values = {opt.value for opt in f.options}
            if isinstance(val, list):
                for single_val in val:
                    if str(single_val) not in allowed_values:
                        raise AppException(f"Invalid option '{single_val}' for field '{f.label}'", status_code=400)
            else:
                val_str = str(val)
                if val_str not in allowed_values:
                    raise AppException(f"Invalid option '{val_str}' for field '{f.label}'", status_code=400)

    # 5. Insert submission and bulk save answers in a transaction
    try:
        submission = FormSubmission(
            form_id=form.id,
            form_version_id=version.id,
            status="submitted",
            submitted_by=submitted_by,
            ip_address=ip_address,
            user_agent=user_agent
        )
        db.add(submission)
        db.flush()  # Acquire submission.id

        answers_mappings = []
        for key, val in answers.items():
            f = fields_map[key]
            ans_value = None
            ans_json = None

            # Handle complex vs simple values
            if isinstance(val, (list, dict)):
                ans_json = val
                ans_value = str(val)
            else:
                ans_value = str(val) if val is not None else None

            answers_mappings.append({
                "submission_id": submission.id,
                "field_id": f.id,
                "field_key": f.field_key,
                "field_label": f.label,
                "field_type": f.field_type,
                "answer_value": ans_value,
                "answer_json": ans_json
            })

        if answers_mappings:
            db.bulk_insert_mappings(SubmissionAnswer, answers_mappings)

        db.commit()
        db.refresh(submission)

        # 6. Try to automatically trigger workflow if an active default workflow definition exists
        try:
            from app.models.workflow import WorkflowDefinition
            # Resolve active workflow attached to the submitted form/version
            # Prioritize default active workflow, fall back to the latest active definition
            workflow_def = db.query(WorkflowDefinition).filter(
                WorkflowDefinition.form_id == form.id,
                WorkflowDefinition.is_active == True
            ).order_by(WorkflowDefinition.is_default.desc(), WorkflowDefinition.version_number.desc()).first()

            if workflow_def:
                from app.services.workflow_instance_service import create_workflow_instance
                from app.services.workflow_engine_service import start_execution
                from app.schemas.workflow import WorkflowInstanceCreate
                
                wf_instance = None
                try:
                    # Create WorkflowInstance
                    wf_instance = create_workflow_instance(
                        db=db,
                        submission_id=submission.id,
                        schema=WorkflowInstanceCreate(workflow_definition_id=workflow_def.id),
                        started_by=submitted_by
                    )
                    # Adjust status to 'pending' so start_execution() validation passes
                    wf_instance.status = "pending"
                    db.commit()
                    # Start workflow execution (creates first task and updates status to in_progress)
                    start_execution(db, wf_instance.id)
                except Exception as e:
                    # Log the failure with diagnostic info
                    import logging
                    logger = logging.getLogger(__name__)
                    logger.error(
                        f"Workflow execution failed to initialize for submission {submission.id} (Form ID: {form.id}): {str(e)}",
                        exc_info=True
                    )
                    
                    # Rollback/Clean up partially initialized workflow records
                    try:
                        from app.models.workflow import WorkflowInstance, WorkflowTask
                        if wf_instance:
                            db.query(WorkflowTask).filter(
                                WorkflowTask.workflow_instance_id == wf_instance.id
                            ).delete()
                            db.delete(wf_instance)
                            db.commit()
                        else:
                            # In case create_workflow_instance failed mid-execution, search by submission_id
                            half_instances = db.query(WorkflowInstance).filter(
                                WorkflowInstance.submission_id == submission.id
                            ).all()
                            for inst in half_instances:
                                db.query(WorkflowTask).filter(
                                    WorkflowTask.workflow_instance_id == inst.id
                                ).delete()
                                db.delete(inst)
                            db.commit()
                    except Exception as cleanup_err:
                        logger.error(f"Failed to clean up workflow records: {str(cleanup_err)}", exc_info=True)
                        db.rollback()
                    
                    # Update submission status to reflect error state
                    try:
                        submission.status = "workflow_failed"
                        db.commit()
                        db.refresh(submission)
                    except Exception as status_err:
                        logger.error(f"Failed to update submission status to workflow_failed: {str(status_err)}", exc_info=True)
                        db.rollback()
        except Exception as outer_e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"Error checking/starting workflow for submission {submission.id}: {str(outer_e)}", exc_info=True)

        return submission
    except Exception:
        db.rollback()
        raise


def get_form_submissions(
    db: Session,
    form_id: int,
    page: int = 1,
    limit: int = 10,
    search: str | None = None,
    status: str | None = None,
    sort: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None
) -> dict:
    """
    Retrieves submissions for a given form ID with pagination, search, and filters.
    """
    query = (
        db.query(FormSubmission)
        .options(selectinload(FormSubmission.answers))
        .filter(FormSubmission.form_id == form_id)
    )

    if search:
        query = query.filter(
            FormSubmission.answers.any(
                SubmissionAnswer.answer_value.ilike(f"%{search}%")
            )
        )

    if status:
        query = query.filter(FormSubmission.status == status)

    if from_date:
        query = query.filter(FormSubmission.submitted_at >= from_date)
    if to_date:
        query = query.filter(FormSubmission.submitted_at <= to_date)

    if sort:
        col, order = sort.split("_") if "_" in sort else (sort, "asc")
        attr = getattr(FormSubmission, col, None)
        if attr:
            query = query.order_by(attr.desc() if order == "desc" else attr.asc())
    else:
        query = query.order_by(FormSubmission.submitted_at.desc())

    total = query.count()
    offset = (page - 1) * limit
    items = query.offset(offset).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit
    }


def get_submission(db: Session, submission_id: int) -> FormSubmission | None:
    """
    Retrieves a single form submission and its answers by ID, using eager loading.
    """
    return (
        db.query(FormSubmission)
        .options(selectinload(FormSubmission.answers))
        .filter(FormSubmission.id == submission_id)
        .first()
    )


def delete_submission(db: Session, submission_id: int) -> bool:
    """
    Deletes a submission and its associated answers in database.
    """
    submission = db.query(FormSubmission).filter(FormSubmission.id == submission_id).first()
    if not submission:
        return False
    try:
        db.delete(submission)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise


def get_all_submissions(
    db: Session,
    page: int = 1,
    limit: int = 10,
    search: str | None = None,
    status: str | None = None,
    sort: str | None = None,
    from_date: datetime | None = None,
    to_date: datetime | None = None
) -> dict:
    """
    Retrieves all submissions in the system with pagination, search, and filters.
    """
    query = (
        db.query(FormSubmission)
        .options(selectinload(FormSubmission.answers))
    )

    if search:
        query = query.filter(
            FormSubmission.answers.any(
                SubmissionAnswer.answer_value.ilike(f"%{search}%")
            )
        )

    if status:
        query = query.filter(FormSubmission.status == status)

    if from_date:
        query = query.filter(FormSubmission.submitted_at >= from_date)
    if to_date:
        query = query.filter(FormSubmission.submitted_at <= to_date)

    if sort:
        col, order = sort.split("_") if "_" in sort else (sort, "asc")
        attr = getattr(FormSubmission, col, None)
        if attr:
            query = query.order_by(attr.desc() if order == "desc" else attr.asc())
    else:
        query = query.order_by(FormSubmission.submitted_at.desc())

    total = query.count()
    offset = (page - 1) * limit
    items = query.offset(offset).limit(limit).all()

    return {
        "items": items,
        "total": total,
        "page": page,
        "limit": limit
    }

