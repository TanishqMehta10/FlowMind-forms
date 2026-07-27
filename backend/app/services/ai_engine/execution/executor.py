import secrets
from sqlalchemy.orm import Session
from app.models.field import Field
from app.models.field_option import FieldOption
from app.models.conditional_rule import ConditionalRule
from app.models.workflow import WorkflowDefinition, WorkflowStep
from app.services.ai_engine.execution.exceptions import ExecutionError

class PatchExecutor:
    """
    Applies individual execution steps (add_field, update_field, delete_field, update_workflow)
    to database draft version models.
    """
    def __init__(self, db: Session):
        self.db = db

    def execute_step(
        self,
        step: dict,
        draft_version_id: int,
        key_mapping: dict[str, str],
        draft_workflow_id: int | None
    ):
        """
        Executes a single plan step on draft version entities in the DB.
        """
        action = step.get("action")
        target = step.get("target")
        payload = step.get("payload", {})
        if target == "fields":
            if action == "add_field":
                raw_key = payload.get("field_key", "new_field")
                parts = raw_key.rsplit("_", 1)
                if len(parts) == 2 and len(parts[1]) == 8 and all(c in "0123456789abcdef" for c in parts[1].lower()):
                    prefix = parts[0]
                else:
                    prefix = raw_key
                new_key = f"{prefix}_{secrets.token_hex(4)}"
                key_mapping[raw_key] = new_key
                
                # Fetch max sort_order
                fields = self.db.query(Field).filter(Field.form_version_id == draft_version_id).all()
                max_order = max([f.sort_order for f in fields]) if fields else 0
                
                new_field = Field(
                    form_version_id=draft_version_id,
                    label=payload.get("label", "New Field"),
                    field_key=new_key,
                    field_type=payload.get("field_type", "text"),
                    placeholder=payload.get("placeholder", ""),
                    default_value=payload.get("default_value", ""),
                    is_required=payload.get("is_required", False),
                    sort_order=max_order + 1
                )
                self.db.add(new_field)
                self.db.flush()
                
                # Create options if present
                for idx, opt in enumerate(payload.get("options", [])):
                    new_opt = FieldOption(
                        field_id=new_field.id,
                        label=opt.get("label") or opt.get("value"),
                        value=opt.get("value"),
                        sort_order=idx + 1
                    )
                    self.db.add(new_opt)
                    
            elif action == "update_field":
                raw_key = payload.get("field_key")
                mapped_key = key_mapping.get(raw_key, raw_key)
                
                field = (
                    self.db.query(Field)
                    .filter(Field.form_version_id == draft_version_id, Field.field_key == mapped_key)
                    .first()
                )
                if not field:
                    raise ExecutionError(f"Target update field key '{raw_key}' (mapped: '{mapped_key}') not found in draft.")
                
                # Update attributes
                if "label" in payload:
                    field.label = payload["label"]
                if "placeholder" in payload:
                    field.placeholder = payload["placeholder"]
                if "is_required" in payload:
                    field.is_required = payload["is_required"]
                if "field_type" in payload:
                    field.field_type = payload["field_type"]
                if "default_value" in payload:
                    field.default_value = payload["default_value"]
                    
            elif action == "delete_field":
                raw_key = payload.get("field_key")
                mapped_key = key_mapping.get(raw_key, raw_key)
                
                field = (
                    self.db.query(Field)
                    .filter(Field.form_version_id == draft_version_id, Field.field_key == mapped_key)
                    .first()
                )
                if field:
                    self.db.delete(field)

        elif target == "workflow":
            if not draft_workflow_id:
                # If no workflow existed, create a new WorkflowDefinition
                latest_wf = (
                    self.db.query(WorkflowDefinition)
                    .join(FormVersion, FormVersion.form_id == WorkflowDefinition.form_id)
                    .filter(FormVersion.id == draft_version_id)
                    .first()
                )
                # Query form_id from FormVersion
                fv = self.db.query(FormVersion).filter(FormVersion.id == draft_version_id).first()
                form_id = fv.form_id if fv else 0
                
                new_wf = WorkflowDefinition(
                    form_id=form_id,
                    name=payload.get("name", "Standard Workflow"),
                    description=payload.get("description", "AI Recommended Flow"),
                    version_number=1,
                    is_default=True,
                    is_active=True
                )
                self.db.add(new_wf)
                self.db.flush()
                draft_workflow_id = new_wf.id
                
            if action == "update_workflow":
                # Find the WorkflowDefinition
                wf_def = self.db.query(WorkflowDefinition).filter(WorkflowDefinition.id == draft_workflow_id).first()
                if not wf_def:
                    raise ExecutionError(f"Target workflow ID {draft_workflow_id} not found.")
                
                if "name" in payload:
                    wf_def.name = payload["name"]
                if "description" in payload:
                    wf_def.description = payload["description"]
                
                # Check for step removals
                if "remove_step" in payload:
                    step_name = payload["remove_step"]
                    step = (
                        self.db.query(WorkflowStep)
                        .filter(WorkflowStep.workflow_definition_id == draft_workflow_id, WorkflowStep.name == step_name)
                        .first()
                    )
                    if step:
                        self.db.delete(step)
                
                # Check for step replacements or additions
                if "steps" in payload:
                    # Drop existing steps and replace
                    self.db.query(WorkflowStep).filter(WorkflowStep.workflow_definition_id == draft_workflow_id).delete()
                    for idx, s in enumerate(payload["steps"]):
                        new_step = WorkflowStep(
                            workflow_definition_id=draft_workflow_id,
                            step_order=idx + 1,
                            name=s.get("name"),
                            step_type=s.get("step_type", "approval"),
                            assignee_type=s.get("assignee_type", "role"),
                            assigned_user_id=s.get("assigned_user_id"),
                            assigned_role=s.get("assigned_role"),
                            is_active=True
                        )
                        self.db.add(new_step)
                        
                elif "name" in payload and "remove_step" not in payload:
                    # Append a single step
                    steps = self.db.query(WorkflowStep).filter(WorkflowStep.workflow_definition_id == draft_workflow_id).all()
                    max_order = max([s.step_order for s in steps]) if steps else 0
                    
                    new_step = WorkflowStep(
                        workflow_definition_id=draft_workflow_id,
                        step_order=max_order + 1,
                        name=payload.get("name"),
                        step_type=payload.get("step_type", "approval"),
                        assignee_type=payload.get("assignee_type", "role"),
                        assigned_user_id=payload.get("assigned_user_id"),
                        assigned_role=payload.get("assigned_role"),
                        is_active=True
                    )
                    self.db.add(new_step)
                    
        self.db.flush()
