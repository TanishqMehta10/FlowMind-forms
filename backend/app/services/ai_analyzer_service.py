import secrets
from sqlalchemy.orm import Session
from app.models.ai_copilot import AIFormAnalysis
from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.field import Field
from app.models.field_option import FieldOption
from app.models.workflow import WorkflowDefinition
from app.services.llm_adapter import get_llm_adapter
from app.exceptions.custom_exceptions import AppException
from app.schemas.ai_copilot import AIAnalysisResponse, AIRecommendationSchema, AIScorecardSchema
from app.services.recommendation_providers import get_recommendation_provider


def analyze_form_service(db: Session, form_id: int) -> AIFormAnalysis:
    db_form = db.query(Form).filter(Form.id == form_id).first()
    if not db_form:
        raise AppException("Form not found", status_code=404)
        
    # Get current fields from version
    version = db_form.published_version or db.query(FormVersion).filter(FormVersion.form_id == form_id).order_by(FormVersion.version_number.desc()).first()
        
    fields_list = []
    if version:
        for f in version.fields:
            fields_list.append({
                "label": f.label,
                "field_key": f.field_key,
                "field_type": f.field_type,
                "is_required": f.is_required,
                "placeholder": f.placeholder,
                "default_value": f.default_value
            })
            
    adapter = get_llm_adapter()
    analysis_data = adapter.analyze_form(db_form.title, fields_list)
    
    # 1. Modular Provider Context Inference
    provider = get_recommendation_provider(db_form.title, db_form.description)
    
    # 2. Business Completeness analysis
    recommended_fields = provider.get_recommended_fields()
    missing_recommendations = []
    matched_count = 0
    
    existing_lower_labels = {f["label"].lower().strip() for f in fields_list}
    existing_lower_keys = {f["field_key"].lower().strip() for f in fields_list}
    
    for rec in recommended_fields:
        rec_label = rec["label"].lower().strip()
        rec_key = rec["field_key"].lower().strip()
        
        # Check matching by label or key name
        matched = False
        for ex_lbl in existing_lower_labels:
            if rec_label in ex_lbl or ex_lbl in rec_label:
                matched = True
                break
        for ex_key in existing_lower_keys:
            if rec_key in ex_key or ex_key in rec_key:
                matched = True
                break
                
        if matched:
            matched_count += 1
        else:
            field_payload = {
                "label": rec["label"],
                "field_key": rec["field_key"],
                "field_type": rec["field_type"],
                "is_required": rec["is_required"],
                "placeholder": rec.get("placeholder"),
                "options": rec.get("options", []),
                "explanation": rec["reason"]
            }
            missing_recommendations.append({
                "problem": f"Missing Recommended Field: {rec['label']}",
                "reason": rec["reason"],
                "suggested_fix": f"Add the '{rec['label']}' field to this form.",
                "expected_improvement": rec["expected_improvement"],
                "priority": rec["priority"],
                "category": "business",
                "industry_best_practice": f"Forms for {provider.get_provider_name()} require a {rec['label']} to be complete.",
                "estimated_score_improvement": rec["score_impact"],
                "field_to_add": field_payload,
                "action_data": {
                    "fix_type": "add_field",
                    "action_data": field_payload
                }
            })
            
    total_recs = len(recommended_fields)
    business_score = 100.0 if total_recs == 0 else (matched_count / total_recs) * 100.0
    
    # 3. Workflow Quality analysis
    # Fetch default active workflow definition
    wf_def = db.query(WorkflowDefinition).filter(
        WorkflowDefinition.form_id == form_id,
        WorkflowDefinition.is_active == True
    ).first()
    
    steps_count = len(wf_def.steps) if (wf_def and wf_def.steps) else 0
    wf_recs = provider.get_workflow_recommendations(steps_count)
    
    # Add categories to workflow recommendations
    formatted_wf_recs = []
    from app.services.recommendation_providers import (
        LeaveRecommendationProvider,
        VendorRecommendationProvider,
        ExpenseRecommendationProvider,
        RecruitmentRecommendationProvider,
        HospitalRecommendationProvider
    )
    for wr in wf_recs:
        steps = []
        if isinstance(provider, LeaveRecommendationProvider):
            steps = [
                {"name": "Line Manager Approval", "step_type": "approval", "assigned_to_role": "manager", "sort_order": 1},
                {"name": "HR Compliance Audit", "step_type": "approval", "assigned_to_role": "hr", "sort_order": 2}
            ]
        elif isinstance(provider, VendorRecommendationProvider):
            steps = [
                {"name": "Procurement Review", "step_type": "approval", "assigned_to_role": "procurement", "sort_order": 1},
                {"name": "Legal Sign-off", "step_type": "approval", "assigned_to_role": "legal", "sort_order": 2}
            ]
        elif isinstance(provider, ExpenseRecommendationProvider):
            steps = [
                {"name": "Manager Audit", "step_type": "approval", "assigned_to_role": "manager", "sort_order": 1},
                {"name": "Finance Release", "step_type": "approval", "assigned_to_role": "finance", "sort_order": 2}
            ]
        elif isinstance(provider, RecruitmentRecommendationProvider):
            steps = [
                {"name": "Hiring Manager Screening", "step_type": "approval", "assigned_to_role": "manager", "sort_order": 1}
            ]
        elif isinstance(provider, HospitalRecommendationProvider):
            steps = [
                {"name": "Nurse Triaging", "step_type": "approval", "assigned_to_role": "nurse", "sort_order": 1}
            ]

        formatted_wf_recs.append({
            "problem": wr["problem"],
            "reason": wr["reason"],
            "suggested_fix": wr["suggested_fix"],
            "expected_improvement": wr["expected_improvement"],
            "priority": wr["priority"],
            "category": "workflow",
            "industry_best_practice": "Enterprise operations require audit trails with dual approval routing.",
            "estimated_score_improvement": 15.0,
            "field_to_add": None,
            "action_data": {
                "fix_type": "add_workflow",
                "steps": steps
            }
        })
        
    if not wf_def:
        wf_score = 20.0
    elif steps_count == 0:
        wf_score = 45.0
    elif steps_count == 1:
        wf_score = 75.0
    else:
        wf_score = 95.0
        
    # 4. UX Quality analysis
    total_fields = len(fields_list)
    ux_score = 75.0
    ux_recs = []
    
    if total_fields > 12:
        ux_score -= 15.0
        ux_recs.append({
            "problem": "Form Layout Too Long",
            "reason": f"This form contains {total_fields} fields. Long forms increase drop-off rates.",
            "suggested_fix": "Consider simplifying fields or dividing them into pages.",
            "expected_improvement": "Improves conversion rates by up to 25%.",
            "priority": "medium",
            "category": "best_practices",
            "industry_best_practice": "Keep forms under 10 fields for maximum completion compliance.",
            "estimated_score_improvement": 10.0,
            "field_to_add": None
        })
    elif total_fields < 3 and total_fields > 0:
        ux_score -= 10.0
        ux_recs.append({
            "problem": "Form Layout Too Short",
            "reason": "Very short forms fail to gather sufficient context.",
            "suggested_fix": "Examine missing metadata recommendations.",
            "expected_improvement": "Provides complete database records.",
            "priority": "low",
            "category": "best_practices",
            "field_to_add": None
        })
        
    # Check placeholders coverage
    fields_with_placeholder = sum(1 for f in fields_list if f.get("placeholder"))
    if total_fields > 0:
        placeholder_ratio = fields_with_placeholder / total_fields
        ux_score += placeholder_ratio * 20.0
        if placeholder_ratio < 0.6:
            updates = []
            for f in fields_list:
                if not f.get("placeholder"):
                    updates.append({
                        "field_key": f["field_key"],
                        "placeholder": f"e.g. Enter {f['label'].lower()}"
                    })
            ux_recs.append({
                "problem": "Missing Placeholders",
                "reason": "Multiple fields lack input placeholders to guide users.",
                "suggested_fix": "Add descriptive placeholder examples to all fields.",
                "expected_improvement": "Reduces validation and submit errors.",
                "priority": "low",
                "category": "best_practices",
                "industry_best_practice": "Always provide sample values to clarify expectations.",
                "estimated_score_improvement": 5.0,
                "field_to_add": None,
                "action_data": {
                    "fix_type": "apply_metadata",
                    "updates": updates
                }
            })
    else:
        ux_score = 100.0  # empty forms get a default score
        
    # 5. Compound Overall Score Calculation
    tech_scorecard = analysis_data.get("scores", {})
    tech_overall = tech_scorecard.get("overall", 80.0)
    
    weighted_overall = (0.4 * tech_overall) + (0.3 * business_score) + (0.2 * wf_score) + (0.1 * ux_score)
    
    enriched_scores = {
        "overall": round(weighted_overall, 1),
        "validation": tech_scorecard.get("validation", 80.0),
        "security": tech_scorecard.get("security", 80.0),
        "accessibility": tech_scorecard.get("accessibility", 80.0),
        "ux": tech_scorecard.get("ux", 80.0),
        "performance": tech_scorecard.get("performance", 80.0),
        "compliance": tech_scorecard.get("compliance", 80.0),
        "business_completeness": round(business_score, 1),
        "workflow_quality": round(wf_score, 1),
        "ux_quality": round(ux_score, 1)
    }
    
    # 6. Merge recommendations list
    existing_recs = analysis_data.get("recommendations", [])
    merged_recs = []
    
    # Add technical categories
    for r in existing_recs:
        prob = r.get("problem", "")
        action_data = None

        if "upload security" in prob.lower():
            if version:
                file_keys = [f.field_key for f in version.fields if f.field_type == "file"]
                if file_keys:
                    action_data = {
                        "fix_type": "apply_metadata",
                        "updates": [
                            {
                                "field_key": fk,
                                "placeholder": "Allowed: PDF, DOC, DOCX, PNG, JPG, JPEG (Max 10MB)"
                            } for fk in file_keys
                        ]
                    }

        elif "gdpr" in prob.lower() or "privacy consent" in prob.lower():
            action_data = {
                "fix_type": "add_field",
                "action_data": {
                    "label": "I agree to the Privacy Policy.",
                    "field_key": "privacy_consent",
                    "field_type": "checkbox",
                    "is_required": True,
                    "placeholder": "Required agreement link to Privacy Policy",
                    "options": [{"label": "I agree", "value": "agree"}]
                }
            }

        elif "email" in prob.lower() or "domain validation" in prob.lower():
            if version:
                email_keys = [f.field_key for f in version.fields if "email" in f.field_key.lower() or "email" in f.label.lower()]
                if email_keys:
                    action_data = {
                        "fix_type": "apply_metadata",
                        "updates": [
                            {
                                "field_key": ek,
                                "placeholder": "e.g. name@company.com (Format checked)",
                                "is_required": True
                            } for ek in email_keys
                        ]
                    }

        elif "excessive required" in prob.lower() or "required fields" in prob.lower():
            if version:
                updates = []
                for f in version.fields:
                    if f.is_required and f.field_key not in ["employee_name", "company_name", "claimant_name", "requestor_name"]:
                        updates.append({"field_key": f.field_key, "is_required": False})
                if updates:
                    action_data = {
                        "fix_type": "apply_metadata",
                        "updates": updates
                    }

        elif "placeholder" in prob.lower():
            if version:
                updates = [
                    {"field_key": f.field_key, "placeholder": f"e.g. Enter {f.label.lower()}"}
                    for f in version.fields if not f.placeholder
                ]
                if updates:
                    action_data = {
                        "fix_type": "apply_metadata",
                        "updates": updates
                    }

        elif "help text" in prob.lower():
            if version:
                updates = [
                    {"field_key": f.field_key, "placeholder": f"Provide helpful details for {f.label.lower()}"}
                    for f in version.fields
                ]
                if updates:
                    action_data = {
                        "fix_type": "apply_metadata",
                        "updates": updates
                    }

        elif "tooltip" in prob.lower():
            if version:
                updates = [
                    {"field_key": f.field_key, "placeholder": f"Help tooltip for {f.label.lower()}"}
                    for f in version.fields
                ]
                if updates:
                    action_data = {
                        "fix_type": "apply_metadata",
                        "updates": updates
                    }

        elif "password" in prob.lower():
            if version:
                pwd_keys = [f.field_key for f in version.fields if "password" in f.field_key.lower() or "password" in f.label.lower()]
                if pwd_keys:
                    action_data = {
                        "fix_type": "apply_metadata",
                        "updates": [
                            {
                                "field_key": pk,
                                "placeholder": "Min 8 chars, 1 uppercase, 1 special char"
                            } for pk in pwd_keys
                        ]
                    }

        elif "date" in prob.lower():
            if version:
                date_keys = [f.field_key for f in version.fields if f.field_type == "date" or "date" in f.field_key.lower()]
                if date_keys:
                    action_data = {
                        "fix_type": "apply_metadata",
                        "updates": [
                            {
                                "field_key": dk,
                                "placeholder": "YYYY-MM-DD (Chronological order)"
                            } for dk in date_keys
                        ]
                    }

        elif "numeric" in prob.lower() or "number" in prob.lower():
            if version:
                num_keys = [f.field_key for f in version.fields if f.field_type == "number"]
                if num_keys:
                    action_data = {
                        "fix_type": "apply_metadata",
                        "updates": [
                            {
                                "field_key": nk,
                                "placeholder": "Value must be positive integer"
                            } for nk in num_keys
                        ]
                    }

        if not action_data and version and version.fields:
            action_data = {
                "fix_type": "apply_metadata",
                "updates": [
                    {"field_key": version.fields[0].field_key, "placeholder": "e.g. Validated Layout Check"}
                ]
            }

        merged_recs.append({
            "problem": r.get("problem"),
            "reason": r.get("reason"),
            "suggested_fix": r.get("suggested_fix"),
            "expected_improvement": r.get("expected_improvement"),
            "priority": r.get("priority", "medium"),
            "category": "technical",
            "industry_best_practice": "Technical audits enforce form layout and compliance standards.",
            "estimated_score_improvement": 5.0,
            "field_to_add": None,
            "action_data": action_data
        })
        
    merged_recs.extend(missing_recommendations)
    merged_recs.extend(formatted_wf_recs)
    merged_recs.extend(ux_recs)
    
    db_analysis = AIFormAnalysis(
        form_id=form_id,
        scores=enriched_scores,
        recommendations=merged_recs
    )
    
    db.add(db_analysis)
    db.commit()
    db.refresh(db_analysis)
    return db_analysis


def improve_form_service(db: Session, form_id: int, action: str) -> dict:
    db_form = db.query(Form).filter(Form.id == form_id).first()
    if not db_form:
        raise AppException("Form not found", status_code=404)
        
    # Retrieve active version fields
    version = db_form.published_version or db.query(FormVersion).filter(FormVersion.form_id == form_id).order_by(FormVersion.version_number.desc()).first()
    fields_list = []
    if version:
        for f in version.fields:
            fields_list.append({
                "label": f.label,
                "field_key": f.field_key,
                "field_type": f.field_type,
                "is_required": f.is_required,
                "placeholder": f.placeholder,
                "default_value": f.default_value,
                "options": [{"label": o.label, "value": o.value} for o in f.options]
            })
            
    adapter = get_llm_adapter()
    improved_data = adapter.improve_form(db_form.title, fields_list, action)
    
    return {
        "form_title": improved_data.get("form_title", db_form.title),
        "form_description": db_form.description,
        "fields": improved_data.get("fields", []),
        "rules": [],
        "workflow": None,
        "ai_confidence": improved_data.get("ai_confidence", 95.0)
    }


def apply_analysis_recommendation_service(db: Session, form_id: int, field_data: dict) -> dict:
    db_form = db.query(Form).filter(Form.id == form_id).first()
    if not db_form:
        raise AppException("Form not found", status_code=404)
        
    version = db_form.published_version or db.query(FormVersion).filter(FormVersion.form_id == form_id).order_by(FormVersion.version_number.desc()).first()
    if not version:
        version = FormVersion(form_id=form_id, version_number=1, is_published=False)
        db.add(version)
        db.flush()
        
    max_order = 0
    if version.fields:
        max_order = max(f.sort_order for f in version.fields)
        
    random_suffix = secrets.token_hex(4)
    raw_key = field_data.get("field_key", "field")
    field_key = f"{raw_key}_{random_suffix}"
    
    db_field = Field(
        form_version_id=version.id,
        label=field_data.get("label"),
        field_key=field_key,
        field_type=field_data.get("field_type", "text"),
        placeholder=field_data.get("placeholder"),
        is_required=field_data.get("is_required", False),
        sort_order=max_order + 1
    )
    db.add(db_field)
    db.flush()
    
    # Add options if applicable
    options = field_data.get("options", [])
    for opt_idx, opt in enumerate(options):
        db_opt = FieldOption(
            field_id=db_field.id,
            label=opt.get("label") or opt.get("value"),
            value=opt.get("value"),
            sort_order=opt_idx + 1
        )
        db.add(db_opt)
        
    db.commit()
    return {"success": True, "field_id": db_field.id, "message": f"Field '{db_field.label}' added successfully."}


def apply_fix_service(db: Session, form_id: int, fix_type: str, action_data: dict) -> dict:
    db_form = db.query(Form).filter(Form.id == form_id).first()
    if not db_form:
        raise AppException("Form not found", status_code=404)
        
    version = db_form.published_version or db.query(FormVersion).filter(FormVersion.form_id == form_id).order_by(FormVersion.version_number.desc()).first()
    if not version:
        version = FormVersion(form_id=form_id, version_number=1, is_published=False)
        db.add(version)
        db.flush()
        
    if fix_type == "add_field":
        apply_analysis_recommendation_service(db, form_id, action_data)
        
    elif fix_type == "add_workflow":
        wf_def = db.query(WorkflowDefinition).filter(
            WorkflowDefinition.form_id == form_id,
            WorkflowDefinition.is_active == True
        ).first()
        if not wf_def:
            wf_def = WorkflowDefinition(
                form_id=form_id,
                name=f"{db_form.title} Workflow",
                description="AI Generated Approval Routing Workflow",
                version_number=1,
                is_default=True,
                is_active=True
            )
            db.add(wf_def)
            db.flush()
            
        from app.models.workflow import WorkflowStep
        db.query(WorkflowStep).filter(WorkflowStep.workflow_definition_id == wf_def.id).delete()
        
        steps = action_data.get("steps", [])
        for step in steps:
            db_step = WorkflowStep(
                workflow_definition_id=wf_def.id,
                step_order=step.get("sort_order"),
                name=step.get("name"),
                step_type=step.get("step_type"),
                assignee_type="role",
                assigned_role=step.get("assigned_to_role")
            )
            db.add(db_step)
            
    elif fix_type == "apply_metadata":
        from app.models.field import Field
        updates = action_data.get("updates", [])
        for update in updates:
            f_key = update.get("field_key")
            db_field = db.query(Field).filter(
                Field.form_version_id == version.id,
                Field.field_key == f_key
            ).first()
            if db_field:
                if "placeholder" in update:
                    db_field.placeholder = update["placeholder"]
                if "is_required" in update:
                    db_field.is_required = update["is_required"]
                if "default_value" in update:
                    db_field.default_value = update["default_value"]
                if "label" in update:
                    db_field.label = update["label"]
                if "field_key_new" in update:
                    db_field.field_key = update["field_key_new"]

    elif fix_type == "add_options":
        from app.models.field_option import FieldOption
        field_id = action_data.get("field_id")
        if field_id:
            # Delete existing options first
            db.query(FieldOption).filter(FieldOption.field_id == field_id).delete()
            options = action_data.get("options", [])
            for idx, opt in enumerate(options):
                db_opt = FieldOption(
                    field_id=field_id,
                    label=opt.get("label"),
                    value=opt.get("value"),
                    sort_order=idx + 1
                )
                db.add(db_opt)

    elif fix_type == "remove_rule":
        from app.models.conditional_rule import ConditionalRule
        rule_id = action_data.get("rule_id")
        if rule_id:
            db.query(ConditionalRule).filter(ConditionalRule.id == rule_id).delete()
                    
    elif fix_type == "reorder_fields":
        from app.models.field import Field
        ordering = action_data.get("ordering", [])
        for idx, f_key in enumerate(ordering):
            db_field = db.query(Field).filter(
                Field.form_version_id == version.id,
                Field.field_key == f_key
            ).first()
            if db_field:
                db_field.sort_order = idx + 1
                
    elif fix_type == "resolve_all":
        sub_fixes = action_data.get("fixes", [])
        for sf in sub_fixes:
            apply_fix_service(db, form_id, sf.get("fix_type"), sf.get("action_data"))
            
    db.commit()
    return {"success": True, "message": "AI Copilot improvements applied successfully."}


def get_form_snapshot_service(db: Session, form_id: int) -> dict:
    db_form = db.query(Form).filter(Form.id == form_id).first()
    if not db_form:
        raise AppException("Form not found", status_code=404)
        
    version = db_form.published_version or db.query(FormVersion).filter(FormVersion.form_id == form_id).order_by(FormVersion.version_number.desc()).first()
    if not version:
        return {"fields": [], "rules": [], "workflow": None}
        
    fields_list = []
    for f in version.fields:
        fields_list.append({
            "label": f.label,
            "field_key": f.field_key,
            "field_type": f.field_type,
            "placeholder": f.placeholder,
            "default_value": f.default_value,
            "is_required": f.is_required,
            "sort_order": f.sort_order,
            "options": [{"label": o.label, "value": o.value, "sort_order": o.sort_order} for o in f.options]
        })
        
    fields_map = {f.id: f.field_key for f in version.fields}
    rules_list = []
    for r in version.rules:
        rules_list.append({
            "source_field_key": fields_map.get(r.source_field_id),
            "target_field_key": fields_map.get(r.target_field_id),
            "operator": r.operator,
            "comparison_value": r.comparison_value,
            "action_type": r.action_type,
            "execution_order": r.execution_order,
            "is_active": r.is_active
        })
        
    wf_def = db.query(WorkflowDefinition).filter(
        WorkflowDefinition.form_id == form_id,
        WorkflowDefinition.is_active == True
    ).first()
    wf_data = None
    if wf_def:
        wf_data = {
            "name": wf_def.name,
            "description": wf_def.description,
            "steps": [{
                "sort_order": s.step_order,
                "name": s.name,
                "step_type": s.step_type,
                "assigned_to_role": s.assigned_role
            } for s in wf_def.steps]
        }
        
    return {
        "fields": fields_list,
        "rules": rules_list,
        "workflow": wf_data
    }


def restore_version_snapshot_service(db: Session, form_id: int, snapshot: dict) -> dict:
    db_form = db.query(Form).filter(Form.id == form_id).first()
    if not db_form:
        raise AppException("Form not found", status_code=404)
        
    version = db_form.published_version or db.query(FormVersion).filter(FormVersion.form_id == form_id).order_by(FormVersion.version_number.desc()).first()
    if not version:
        raise AppException("Form version not found to restore snapshot", status_code=404)
        
    try:
        from app.models.field import Field
        from app.models.field_option import FieldOption
        from app.models.conditional_rule import ConditionalRule
        
        for f in version.fields:
            db.query(FieldOption).filter(FieldOption.field_id == f.id).delete()
        db.query(Field).filter(Field.form_version_id == version.id).delete()
        db.query(ConditionalRule).filter(ConditionalRule.form_version_id == version.id).delete()
        
        fields_snapshot = snapshot.get("fields", [])
        for f in fields_snapshot:
            db_field = Field(
                form_version_id=version.id,
                label=f.get("label"),
                field_key=f.get("field_key"),
                field_type=f.get("field_type"),
                placeholder=f.get("placeholder"),
                default_value=f.get("default_value"),
                is_required=f.get("is_required", False),
                sort_order=f.get("sort_order", 1)
            )
            db.add(db_field)
            db.flush()
            
            options_snapshot = f.get("options", [])
            for opt in options_snapshot:
                db_opt = FieldOption(
                    field_id=db_field.id,
                    label=opt.get("label"),
                    value=opt.get("value"),
                    sort_order=opt.get("sort_order", 1)
                )
                db.add(db_opt)
                
        rules_snapshot = snapshot.get("rules", [])
        ref_fields = db.query(Field).filter(Field.form_version_id == version.id).all()
        fields_map = {f.field_key: f.id for f in ref_fields}
        
        for r in rules_snapshot:
            src_id = fields_map.get(r.get("source_field_key"))
            tgt_id = fields_map.get(r.get("target_field_key"))
            if src_id and tgt_id:
                db_rule = ConditionalRule(
                    form_version_id=version.id,
                    source_field_id=src_id,
                    target_field_id=tgt_id,
                    operator=r.get("operator"),
                    comparison_value=r.get("comparison_value"),
                    action_type=r.get("action_type"),
                    execution_order=r.get("execution_order", 1),
                    is_active=r.get("is_active", True)
                )
                db.add(db_rule)
                
        wf_snapshot = snapshot.get("workflow")
        if wf_snapshot:
            wf_def = db.query(WorkflowDefinition).filter(
                WorkflowDefinition.form_id == form_id,
                WorkflowDefinition.is_active == True
            ).first()
            if not wf_def:
                wf_def = WorkflowDefinition(
                    form_id=form_id,
                    name=wf_snapshot.get("name"),
                    description=wf_snapshot.get("description"),
                    version_number=1,
                    is_default=True,
                    is_active=True
                )
                db.add(wf_def)
                db.flush()
                
            from app.models.workflow import WorkflowStep
            db.query(WorkflowStep).filter(WorkflowStep.workflow_definition_id == wf_def.id).delete()
            
            steps = wf_snapshot.get("steps", [])
            for step in steps:
                db_step = WorkflowStep(
                    workflow_definition_id=wf_def.id,
                    step_order=step.get("sort_order") or step.get("step_order"),
                    name=step.get("name"),
                    step_type=step.get("step_type"),
                    assignee_type="role",
                    assigned_role=step.get("assigned_to_role") or step.get("assigned_role")
                )
                db.add(db_step)
        else:
            wf_def = db.query(WorkflowDefinition).filter(
                WorkflowDefinition.form_id == form_id,
                WorkflowDefinition.is_active == True
            ).first()
            if wf_def:
                from app.models.workflow import WorkflowStep
                db.query(WorkflowStep).filter(WorkflowStep.workflow_definition_id == wf_def.id).delete()
                db.delete(wf_def)
                
        db.commit()
        return {"success": True, "message": "Form state restored from snapshot successfully."}
    except Exception as e:
        db.rollback()
        raise AppException(f"Failed to restore snapshot: {str(e)}", status_code=500)
