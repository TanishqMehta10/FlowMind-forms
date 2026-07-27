from typing import Any
from sqlalchemy.orm import Session
from app.models.conditional_rule import ConditionalRule
from app.models.form_version import FormVersion
from app.models.field import Field


def evaluate_operator(
    operator: str,
    answer_value: Any,
    comparison_value: str | None
) -> bool:
    """
    Safely evaluates a comparison operator against an answer value and a comparison value.

    Returns False on type mismatches or failures without raising exceptions.
    Supports is_empty and is_not_empty even when answer_value is missing.

    Args:
        operator (str): The operator to evaluate.
        answer_value (Any): The user's answer value.
        comparison_value (str | None): The value to compare against.

    Returns:
        bool: True if the condition is met, False otherwise.
    """
    # 1. Handle empty / not empty first
    if operator == "is_empty":
        return answer_value is None or str(answer_value).strip() == ""
    if operator == "is_not_empty":
        return not (answer_value is None or str(answer_value).strip() == "")

    # 2. For all other operators, if answer is missing, condition is False
    if answer_value is None:
        return False

    val_str = str(answer_value)
    comp_str = str(comparison_value) if comparison_value is not None else ""

    try:
        if operator == "equals":
            # Try numeric comparison first, fallback to string comparison
            try:
                return float(answer_value) == float(comparison_value)
            except (ValueError, TypeError):
                return val_str == comp_str

        elif operator == "not_equals":
            try:
                return float(answer_value) != float(comparison_value)
            except (ValueError, TypeError):
                return val_str != comp_str

        elif operator == "greater_than":
            try:
                return float(answer_value) > float(comparison_value)
            except (ValueError, TypeError):
                return val_str > comp_str

        elif operator == "less_than":
            try:
                return float(answer_value) < float(comparison_value)
            except (ValueError, TypeError):
                return val_str < comp_str

        elif operator == "contains":
            return comp_str in val_str

        elif operator == "starts_with":
            return val_str.startswith(comp_str)

        elif operator == "ends_with":
            return val_str.endswith(comp_str)

    except Exception:
        return False

    return False


def evaluate_rules(
    db: Session,
    form_version_id: int,
    answers: dict[str, Any]
) -> dict[str, list[str]] | None:
    """
    Evaluates all active conditional rules for a specific form version against answers.

    - Verifies that the form version exists.
    - Loads all active rules once (no N+1 queries).
    - Loads all fields for the form version once (no N+1 queries).
    - Evaluates rules sequentially ordered by execution_order.
    - Filters out rules referencing deleted or inactive fields.
    - Safe-checks missing answers without throwing exceptions.

    Args:
        db (Session): The database session.
        form_version_id (int): The ID of the form version.
        answers (dict): User answers mapping field key strings to values.

    Returns:
        dict[str, list[str]] | None: Evaluated outcome lists, or None if the form
                                     version does not exist.
    """
    # 1. Verify form version exists
    form_version = (
        db.query(FormVersion)
        .filter(FormVersion.id == form_version_id)
        .first()
    )
    if not form_version:
        return None

    # 2. Load all active conditional rules once, ordered by execution_order
    rules = (
        db.query(ConditionalRule)
        .filter(
            ConditionalRule.form_version_id == form_version_id,
            ConditionalRule.is_active == True
        )
        .order_by(ConditionalRule.execution_order)
        .all()
    )

    # 3. Load all fields once to get key mappings
    fields = (
        db.query(Field)
        .filter(Field.form_version_id == form_version_id)
        .all()
    )

    # 4. Build field_id -> field_key mapping
    fields_map = {f.id: f.field_key for f in fields}

    # Initialize outcomes dictionary
    outcomes = {
        "show": [],
        "hide": [],
        "enable": [],
        "disable": [],
        "require": [],
        "optional": []
    }

    action_mapping = {
        "show": "show",
        "show_field": "show",
        "hide": "hide",
        "hide_field": "hide",
        "enable": "enable",
        "enable_field": "enable",
        "disable": "disable",
        "disable_field": "disable",
        "require": "require",
        "require_field": "require",
        "optional": "optional",
        "optional_field": "optional"
    }

    # 5. Evaluate sequentially
    for rule in rules:
        # Ignore rules referencing fields that do not exist (deleted fields)
        if (rule.source_field_id not in fields_map or
                rule.target_field_id not in fields_map):
            continue

        source_key = fields_map[rule.source_field_id]
        target_key = fields_map[rule.target_field_id]

        # Fetch answer safely
        answer_value = answers.get(source_key)

        # Run condition check
        is_match = evaluate_operator(
            rule.operator,
            answer_value,
            rule.comparison_value
        )

        if is_match:
            action_key = action_mapping.get(rule.action_type)
            if action_key and action_key in outcomes:
                # Avoid duplicate actions
                if target_key not in outcomes[action_key]:
                    outcomes[action_key].append(target_key)

    return outcomes
