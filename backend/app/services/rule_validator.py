from sqlalchemy.orm import Session
from app.models.form_version import FormVersion
from app.models.field import Field


def validate_conditional_rule_relations(
    db: Session,
    form_version_id: int,
    source_field_id: int,
    target_field_id: int
) -> bool:
    """
    Validates form version, source field, and target field relationships for a conditional rule.

    Checks performed:
    1. Ensures source_field_id != target_field_id. Raises ValueError on violation.
    2. Verifies form_version_id exists. Returns False if not found.
    3. Verifies source_field_id exists. Returns False if not found.
    4. Verifies target_field_id exists. Returns False if not found.
    5. Ensures both source and target fields belong to the specified form_version_id.
       Raises ValueError on violation.

    Returns:
        bool: True if all validations succeed and resources exist.
    """
    if source_field_id == target_field_id:
        raise ValueError("Source field and target field cannot be the same")

    # 1. Verify form version exists
    form_version = (
        db.query(FormVersion)
        .filter(FormVersion.id == form_version_id)
        .first()
    )
    if not form_version:
        return False

    # 2. Verify source field exists
    source_field = db.query(Field).filter(Field.id == source_field_id).first()
    if not source_field:
        return False

    # 3. Verify target field exists
    target_field = db.query(Field).filter(Field.id == target_field_id).first()
    if not target_field:
        return False

    # 4. Verify fields belong to the specified form version
    if source_field.form_version_id != form_version_id:
        raise ValueError(
            "Source field does not belong to the specified form version"
        )
    if target_field.form_version_id != form_version_id:
        raise ValueError(
            "Target field does not belong to the specified form version"
        )

    return True
