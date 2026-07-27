from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.schemas.rule_engine import EvaluationRequest, EvaluationResponse
from app.services.rule_engine import evaluate_rules

router = APIRouter(
    prefix="/rule-engine",
    tags=["Rule Engine"]
)


@router.post("/evaluate", response_model=EvaluationResponse)
def evaluate(
    request: EvaluationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Evaluates conditional form rules against user-provided answers.

    Validates form version existence, retrieves all active rules once,
    evaluates comparison operators, and returns lists of required,
    hidden, shown, enabled, disabled, and optional fields.

    Args:
        request (EvaluationRequest): The request payload with version and answers.
        db (Session): The database session.
        current_user (User): The authenticated user.

    Returns:
        EvaluationResponse: The list of field key outcomes grouped by actions.
    """
    outcomes = evaluate_rules(db, request.form_version_id, request.answers)

    if outcomes is None:
        raise HTTPException(
            status_code=404,
            detail="Form Version not found"
        )

    return outcomes
