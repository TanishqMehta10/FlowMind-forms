from sqlalchemy.orm import Session
from app.models.conditional_rule import ConditionalRule
from app.models.form_version import FormVersion
from app.schemas.conditional_rule import (
    ConditionalRuleCreate,
    ConditionalRuleUpdate,
)
from app.services.rule_validator import validate_conditional_rule_relations


def create_rule(
    db: Session,
    form_version_id: int,
    rule: ConditionalRuleCreate
) -> ConditionalRule | None:
    """
    Creates a new conditional rule for a specific form version.

    Validates that the form version and source/target fields exist,
    that they belong to the same form version, and that they are not
    self-referencing.

    Args:
        db (Session): The database session.
        form_version_id (int): The ID of the form version.
        rule (ConditionalRuleCreate): The rule schema payload.

    Returns:
        ConditionalRule | None: The created conditional rule object, or None if
                                any resource is not found.
    """
    form_version = db.query(FormVersion).filter(FormVersion.id == form_version_id).first()
    if form_version:
        from app.models.form import Form
        form = db.query(Form).filter(Form.id == form_version.form_id).first()
        if form and form.is_archived:
            from app.exceptions.custom_exceptions import AppException
            raise AppException("Archived forms cannot be edited", status_code=400)

    # Validate rule field relationships
    exists = validate_conditional_rule_relations(
        db,
        form_version_id,
        rule.source_field_id,
        rule.target_field_id
    )
    if not exists:
        return None

    db_rule = ConditionalRule(
        form_version_id=form_version_id,
        source_field_id=rule.source_field_id,
        target_field_id=rule.target_field_id,
        operator=rule.operator,
        comparison_value=rule.comparison_value,
        action_type=rule.action_type,
        execution_order=rule.execution_order,
        is_active=rule.is_active,
    )

    try:
        db.add(db_rule)
        db.commit()
        db.refresh(db_rule)
        return db_rule
    except Exception:
        db.rollback()
        raise


def get_rules_by_form_version(
    db: Session,
    form_version_id: int
) -> list[ConditionalRule] | None:
    """
    Retrieves all conditional rules for a form version, ordered by execution_order.

    Args:
        db (Session): The database session.
        form_version_id (int): The ID of the form version.

    Returns:
        list[ConditionalRule] | None: A list of conditional rules, or None if the
                                      form version does not exist.
    """
    # Check if form version exists
    form_version = (
        db.query(FormVersion)
        .filter(FormVersion.id == form_version_id)
        .first()
    )
    if not form_version:
        return None

    return (
        db.query(ConditionalRule)
        .filter(ConditionalRule.form_version_id == form_version_id)
        .order_by(ConditionalRule.execution_order)
        .all()
    )


def get_rule_by_id(
    db: Session,
    rule_id: int
) -> ConditionalRule | None:
    """
    Retrieves a single conditional rule by its unique ID.

    Args:
        db (Session): The database session.
        rule_id (int): The ID of the rule.

    Returns:
        ConditionalRule | None: The retrieved conditional rule, or None if not found.
    """
    return (
        db.query(ConditionalRule)
        .filter(ConditionalRule.id == rule_id)
        .first()
    )


def update_rule(
    db: Session,
    rule_id: int,
    rule: ConditionalRuleUpdate
) -> ConditionalRule | None:
    """
    Updates an existing conditional rule.

    If source_field_id or target_field_id is modified, verifies the updated
    fields exist, belong to the same form version, and are not self-referencing.

    Args:
        db (Session): The database session.
        rule_id (int): The ID of the rule to update.
        rule (ConditionalRuleUpdate): The rule update payload.

    Returns:
        ConditionalRule | None: The updated conditional rule object, or None if
                                the rule or updated fields do not exist.
    """
    db_rule = (
        db.query(ConditionalRule)
        .filter(ConditionalRule.id == rule_id)
        .first()
    )
    if not db_rule:
        return None

    form_version = db.query(FormVersion).filter(FormVersion.id == db_rule.form_version_id).first()
    if form_version:
        from app.models.form import Form
        form = db.query(Form).filter(Form.id == form_version.form_id).first()
        if form and form.is_archived:
            from app.exceptions.custom_exceptions import AppException
            raise AppException("Archived forms cannot be edited", status_code=400)

    # Determine final field IDs for cross-field validation
    final_source_id = (
        rule.source_field_id
        if rule.source_field_id is not None
        else db_rule.source_field_id
    )
    final_target_id = (
        rule.target_field_id
        if rule.target_field_id is not None
        else db_rule.target_field_id
    )

    # Perform validation if fields are being updated
    if rule.source_field_id is not None or rule.target_field_id is not None:
        exists = validate_conditional_rule_relations(
            db,
            db_rule.form_version_id,
            final_source_id,
            final_target_id
        )
        if not exists:
            return None

    # Apply updates
    if rule.source_field_id is not None:
        db_rule.source_field_id = rule.source_field_id
    if rule.target_field_id is not None:
        db_rule.target_field_id = rule.target_field_id
    if rule.operator is not None:
        db_rule.operator = rule.operator
    if rule.comparison_value is not None:
        db_rule.comparison_value = rule.comparison_value
    if rule.action_type is not None:
        db_rule.action_type = rule.action_type
    if rule.execution_order is not None:
        db_rule.execution_order = rule.execution_order
    if rule.is_active is not None:
        db_rule.is_active = rule.is_active

    try:
        db.commit()
        db.refresh(db_rule)
        return db_rule
    except Exception:
        db.rollback()
        raise


def delete_rule(
    db: Session,
    rule_id: int
) -> bool:
    """
    Deletes a conditional rule by its ID.

    Args:
        db (Session): The database session.
        rule_id (int): The ID of the rule to delete.

    Returns:
        bool: True if deleted successfully, False if the rule does not exist.
    """
    db_rule = (
        db.query(ConditionalRule)
        .filter(ConditionalRule.id == rule_id)
        .first()
    )
    if not db_rule:
        return False

    form_version = db.query(FormVersion).filter(FormVersion.id == db_rule.form_version_id).first()
    if form_version:
        from app.models.form import Form
        form = db.query(Form).filter(Form.id == form_version.form_id).first()
        if form and form.is_archived:
            from app.exceptions.custom_exceptions import AppException
            raise AppException("Archived forms cannot be edited", status_code=400)

    try:
        db.delete(db_rule)
        db.commit()
        return True
    except Exception:
        db.rollback()
        raise
