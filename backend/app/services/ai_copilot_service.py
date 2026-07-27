import time
import secrets
from sqlalchemy.orm import Session

from app.models.ai_copilot import AICopilotBlueprint
from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.field import Field
from app.models.field_option import FieldOption
from app.models.conditional_rule import ConditionalRule
from app.models.workflow import WorkflowDefinition, WorkflowStep
from app.models.user import User

from app.schemas.ai_copilot import AIBlueprintSchema, AICopilotGenerateRequest, AICopilotCommitRequest
from app.services.llm_adapter import get_llm_adapter
from app.exceptions.custom_exceptions import AppException


def validate_blueprint_security(blueprint: dict):
    """
    Validates field types, checks for circular dependencies in conditional rules, 
    and checks for valid workflow steps and loops.
    """
    fields = blueprint.get("fields", [])
    valid_field_types = {"text", "number", "textarea", "select", "checkbox", "radio", "file"}
    field_keys = set()
    for f in fields:
        fk = f.get("field_key")
        ft = f.get("field_type")
        if not fk or not ft:
            raise AppException("Field key and type are required in blueprint definition", status_code=400)
        if ft not in valid_field_types:
            raise AppException(f"Invalid field type '{ft}' detected in AI generation", status_code=400)
        field_keys.add(fk)
        
    # Validate conditional rules
    rules = blueprint.get("rules", [])
    rule_deps = {}
    for r in rules:
        src = r.get("source_field_key")
        tgt = r.get("target_field_key")
        if not src or not tgt:
            raise AppException("Conditional rules must specify source and target keys", status_code=400)
        if src not in field_keys or tgt not in field_keys:
            raise AppException(f"Rules reference invalid field keys: {src} -> {tgt}", status_code=400)
        if src == tgt:
            raise AppException(f"Circular rule dependency detected: field '{src}' references itself", status_code=400)
        if src not in rule_deps:
            rule_deps[src] = []
        rule_deps[src].append(tgt)
        
    # Circular rule check (DFS)
    visited = set()
    rec_stack = set()

    def has_cycle(node):
        visited.add(node)
        rec_stack.add(node)
        for neighbor in rule_deps.get(node, []):
            if neighbor not in visited:
                if has_cycle(neighbor):
                    return True
            elif neighbor in rec_stack:
                return True
        rec_stack.remove(node)
        return False
        
    for node in rule_deps:
        if node not in visited:
            if has_cycle(node):
                raise AppException("Circular dependencies detected in conditional logic rules", status_code=400)

    # Validate workflow steps
    wf = blueprint.get("workflow")
    if wf:
        steps = wf.get("steps", [])
        step_orders = set()
        for s in steps:
            sname = s.get("name")
            stype = s.get("step_type")
            srole = s.get("assigned_to_role")
            order = s.get("sort_order")
            if not sname or not stype or not srole or order is None:
                raise AppException("Workflow steps require name, type, role, and order", status_code=400)
            if order in step_orders:
                raise AppException(f"Duplicate step order {order} detected in approval chain", status_code=400)
            step_orders.add(order)


def generate_blueprint_service(db: Session, request: AICopilotGenerateRequest, current_user: User) -> AICopilotBlueprint:
    adapter = get_llm_adapter()
    start_time = time.time()
    
    # Get generation content
    prompt = request.prompt
    if request.input_type == "voice" and request.transcript:
        prompt = request.transcript
        
    try:
        raw_blueprint = adapter.generate_blueprint(prompt)
        validate_blueprint_security(raw_blueprint)
        status = "pending"
    except Exception as e:
        # Save as failed blueprint
        raw_blueprint = {"error": str(e)}
        status = "failed"
        if isinstance(e, AppException):
            raise e
        raise AppException(f"AI generation failed: {str(e)}", status_code=400)
        
    gen_time = int((time.time() - start_time) * 1000)
    
    db_blueprint = AICopilotBlueprint(
        user_id=current_user.id,
        prompt=request.prompt,
        transcript=request.transcript,
        input_type=request.input_type,
        provider=adapter.__class__.__name__.replace("LLMAdapter", ""),
        blueprint=raw_blueprint,
        ai_confidence=raw_blueprint.get("ai_confidence", 100.0),
        generation_time_ms=gen_time,
        status=status
    )
    
    db.add(db_blueprint)
    db.commit()
    db.refresh(db_blueprint)
    return db_blueprint


def commit_blueprint_service(db: Session, request: AICopilotCommitRequest, current_user: User) -> dict:
    blueprint = request.blueprint
    validate_blueprint_security(blueprint.dict())
    
    # Randomize keys to enforce unique constraint on field_key
    key_map = {}
    for f in blueprint.fields:
        random_suffix = secrets.token_hex(4)
        key_map[f.field_key] = f"{f.field_key}_{random_suffix}"
    
    # Transaction commit
    try:
        # 1. Create Form
        db_form = Form(
            title=blueprint.form_title,
            description=blueprint.form_description,
            owner_id=current_user.id,
            status="draft",
            current_version=1,
            share_token=secrets.token_urlsafe(16),
            is_public=False
        )
        db.add(db_form)
        db.flush() # get db_form.id
        
        # 2. Create Form Version 1
        db_version = FormVersion(
            form_id=db_form.id,
            version_number=1,
            is_published=False
        )
        db.add(db_version)
        db.flush() # get db_version.id
        
        # 3. Create Fields & Options
        created_fields = {}
        for index, f in enumerate(blueprint.fields):
            random_key = key_map[f.field_key]
            db_field = Field(
                form_version_id=db_version.id,
                label=f.label,
                field_key=random_key,
                field_type=f.field_type,
                placeholder=f.placeholder,
                default_value=f.default_value,
                is_required=f.is_required,
                sort_order=index + 1
            )
            db.add(db_field)
            db.flush()
            created_fields[f.field_key] = db_field.id
            
            # Create field options
            for opt_index, opt in enumerate(f.options):
                db_opt = FieldOption(
                    field_id=db_field.id,
                    label=opt.label,
                    value=opt.value,
                    sort_order=opt_index + 1
                )
                db.add(db_opt)
        
        # 4. Create Conditional Rules
        for r in blueprint.rules:
            db_rule = ConditionalRule(
                form_version_id=db_version.id,
                source_field_id=created_fields[r.source_field_key],
                target_field_id=created_fields[r.target_field_key],
                operator=r.operator,
                comparison_value=r.comparison_value,
                action_type=r.action_type,
                execution_order=1,
                is_active=True
            )
            db.add(db_rule)
            
        # 5. Create Workflow Definition (if provided)
        db_wf = None
        if blueprint.workflow:
            db_wf = WorkflowDefinition(
                form_id=db_form.id,
                name=blueprint.workflow.name,
                description=blueprint.workflow.description,
                version_number=1,
                is_default=True,
                is_active=True
            )
            db.add(db_wf)
            db.flush()
            
            # Create workflow steps
            for step in blueprint.workflow.steps:
                db_step = WorkflowStep(
                    workflow_definition_id=db_wf.id,
                    step_order=step.sort_order,
                    name=step.name,
                    step_type=step.step_type,
                    assignee_type="role",
                    assigned_role=step.assigned_to_role
                )
                db.add(db_step)
        
        # Update blueprint log status if reference exists
        if request.blueprint_id:
            db_log = db.query(AICopilotBlueprint).filter(AICopilotBlueprint.id == request.blueprint_id).first()
            if db_log:
                db_log.status = "committed"
                db_log.blueprint = blueprint.dict() # Store actual committed details
                db.add(db_log)
                
        db.commit()
        return {
            "success": True,
            "form_id": db_form.id,
            "workflow_id": db_wf.id if db_wf else None,
            "message": "FlowMind AI business process generated and committed successfully."
        }
    except Exception as e:
        db.rollback()
        raise AppException(f"Transaction commit failed: {str(e)}", status_code=500)
