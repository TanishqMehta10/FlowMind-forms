import secrets
from sqlalchemy.orm import Session
from app.models.form_version import FormVersion
from app.models.field import Field
from app.models.field_option import FieldOption
from app.models.conditional_rule import ConditionalRule
from app.models.workflow import WorkflowDefinition, WorkflowStep

class VersionManager:
    """
    Manages form version drafting and snapshot cloning.
    Enforces the rule that AI modifications never alter published versions directly.
    """
    def __init__(self, db: Session):
        self.db = db

    def create_draft_version(self, form_id: int) -> tuple[FormVersion, dict[str, str], WorkflowDefinition | None]:
        """
        Creates a new draft version by cloning the latest existing version.
        Regenerates unique field keys to satisfy table constraints, mapping references.
        """
        latest_version = (
            self.db.query(FormVersion)
            .filter(FormVersion.form_id == form_id)
            .order_by(FormVersion.version_number.desc())
            .first()
        )
        
        new_version_num = (latest_version.version_number + 1) if latest_version else 1
        
        # Create draft form version record
        new_version = FormVersion(
            form_id=form_id,
            version_number=new_version_num,
            is_published=False
        )
        self.db.add(new_version)
        self.db.flush()
        
        key_mapping = {}
        
        # Clone fields and options
        if latest_version:
            for old_field in latest_version.fields:
                orig_key = old_field.field_key
                parts = orig_key.rsplit("_", 1)
                if len(parts) == 2 and len(parts[1]) == 8 and all(c in "0123456789abcdef" for c in parts[1].lower()):
                    prefix = parts[0]
                else:
                    prefix = orig_key
                new_key = f"{prefix}_{secrets.token_hex(4)}"
                key_mapping[orig_key] = new_key
                
                new_field = Field(
                    form_version_id=new_version.id,
                    label=old_field.label,
                    field_key=new_key,
                    field_type=old_field.field_type,
                    placeholder=old_field.placeholder,
                    default_value=old_field.default_value,
                    is_required=old_field.is_required,
                    sort_order=old_field.sort_order
                )
                self.db.add(new_field)
                self.db.flush()
                
                for old_opt in old_field.options:
                    new_opt = FieldOption(
                        field_id=new_field.id,
                        label=old_opt.label,
                        value=old_opt.value,
                        sort_order=old_opt.sort_order
                    )
                    self.db.add(new_opt)
                    
            # Clone conditional rules (with translated key references)
            for old_rule in latest_version.rules:
                new_rule = ConditionalRule(
                    form_version_id=new_version.id,
                    source_field_key=key_mapping.get(old_rule.source_field_key, old_rule.source_field_key),
                    target_field_key=key_mapping.get(old_rule.target_field_key, old_rule.target_field_key),
                    operator=old_rule.operator,
                    comparison_value=old_rule.comparison_value,
                    action_type=old_rule.action_type,
                    execution_order=old_rule.execution_order,
                    is_active=old_rule.is_active
                )
                self.db.add(new_rule)
                
        # Clone active workflow definitions
        latest_wf = (
            self.db.query(WorkflowDefinition)
            .filter(WorkflowDefinition.form_id == form_id, WorkflowDefinition.is_active == True)
            .order_by(WorkflowDefinition.version_number.desc())
            .first()
        )
        new_wf = None
        if latest_wf:
            new_wf = WorkflowDefinition(
                form_id=form_id,
                name=latest_wf.name,
                description=latest_wf.description,
                version_number=latest_wf.version_number + 1,
                is_default=latest_wf.is_default,
                is_active=True
            )
            self.db.add(new_wf)
            self.db.flush()
            
            for old_step in latest_wf.steps:
                new_step = WorkflowStep(
                    workflow_definition_id=new_wf.id,
                    step_order=old_step.step_order,
                    name=old_step.name,
                    step_type=old_step.step_type,
                    assignee_type=old_step.assignee_type,
                    assigned_user_id=old_step.assigned_user_id,
                    assigned_role=old_step.assigned_role,
                    escalation_timeout_mins=old_step.escalation_timeout_mins,
                    is_active=old_step.is_active
                )
                self.db.add(new_step)
                
        self.db.flush()
        return new_version, key_mapping, new_wf
