from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.conditional_rule import (
    ConditionalRuleCreate,
    ConditionalRuleUpdate,
    ConditionalRuleResponse,
)
from app.services.conditional_rule_service import (
    create_rule,
    get_rules_by_form_version,
    get_rule_by_id,
    update_rule,
    delete_rule,
)

router = APIRouter(tags=["Conditional Rules"])


@router.post(
    "/form-versions/{form_version_id}/conditional-rules",
    response_model=ConditionalRuleResponse
)
def add_rule(
    form_version_id: int,
    rule: ConditionalRuleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Creates a new conditional rule for the specified form version.

    Validates that:
    - The form version, source field, and target field all exist in the database.
    - Both fields belong to the specified form version.
    - The source field and target field are not identical.

    Args:
        form_version_id (int): The ID of the form version.
        rule (ConditionalRuleCreate): The rule creation body.
        db (Session): The database session.
        current_user (User): The authenticated user.

    Returns:
        ConditionalRuleResponse: The created conditional rule.
    """
    try:
        db_rule = create_rule(db, form_version_id, rule)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    if db_rule is None:
        raise HTTPException(
            status_code=404,
            detail="Form Version or Field not found"
        )

    return db_rule


@router.get(
    "/form-versions/{form_version_id}/conditional-rules",
    response_model=list[ConditionalRuleResponse]
)
def read_rules(
    form_version_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves all conditional rules associated with a specific form version.

    Args:
        form_version_id (int): The ID of the form version.
        db (Session): The database session.
        current_user (User): The authenticated user.

    Returns:
        list[ConditionalRuleResponse]: The list of conditional rules.
    """
    db_rules = get_rules_by_form_version(db, form_version_id)

    if db_rules is None:
        raise HTTPException(
            status_code=404,
            detail="Form Version not found"
        )

    return db_rules


@router.get(
    "/conditional-rules/{rule_id}",
    response_model=ConditionalRuleResponse
)
def read_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves a single conditional rule by its ID.

    Args:
        rule_id (int): The ID of the conditional rule.
        db (Session): The database session.
        current_user (User): The authenticated user.

    Returns:
        ConditionalRuleResponse: The retrieved conditional rule.
    """
    db_rule = get_rule_by_id(db, rule_id)

    if db_rule is None:
        raise HTTPException(
            status_code=404,
            detail="Conditional Rule not found"
        )

    return db_rule


@router.put(
    "/conditional-rules/{rule_id}",
    response_model=ConditionalRuleResponse
)
def edit_rule(
    rule_id: int,
    rule: ConditionalRuleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Updates an existing conditional rule.

    If source_field_id or target_field_id is modified, validates that:
    - The updated fields exist.
    - Both fields belong to the rule's form version.
    - The source field and target field are not identical.

    Args:
        rule_id (int): The ID of the conditional rule.
        rule (ConditionalRuleUpdate): The rule update payload.
        db (Session): The database session.
        current_user (User): The authenticated user.

    Returns:
        ConditionalRuleResponse: The updated conditional rule.
    """
    try:
        db_rule = update_rule(db, rule_id, rule)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    if db_rule is None:
        raise HTTPException(
            status_code=404,
            detail="Conditional Rule or Field not found"
        )

    return db_rule


@router.delete("/conditional-rules/{rule_id}")
def remove_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Deletes a conditional rule from the system.

    Args:
        rule_id (int): The ID of the conditional rule.
        db (Session): The database session.
        current_user (User): The authenticated user.

    Returns:
        dict: A confirmation message.
    """
    deleted = delete_rule(db, rule_id)

    if not deleted:
        raise HTTPException(
            status_code=404,
            detail="Conditional Rule not found"
        )

    return {
        "message": "Conditional rule deleted successfully"
    }
