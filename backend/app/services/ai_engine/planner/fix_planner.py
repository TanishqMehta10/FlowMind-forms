import copy
import hashlib
from app.services.ai_engine.schemas.base import (
    FusedRecommendation,
    ExecutionStep,
    RollbackStep,
    StatePreview,
    FixPlan
)

class FixPlanningEngine:
    """
    Translates fused form recommendations into structured execution and rollback plans.
    Resolves step dependencies, performs topological sorting, and builds before/after previews.
    """
    def __init__(self):
        pass

    def _generate_id(self, key_parts: list[str]) -> str:
        raw_key = ":".join(key_parts).lower()
        return hashlib.sha256(raw_key.encode()).hexdigest()[:12]

    def _generate_step_id(self, action: str, target: str, suffix: str) -> str:
        raw_key = f"{action}:{target}:{suffix}"
        return f"step_{hashlib.sha256(raw_key.encode()).hexdigest()[:8]}"

    def generate_execution_plan(
        self,
        form_snapshot: dict,
        recommendations: list[FusedRecommendation]
    ) -> FixPlan:
        """
        Builds a comprehensive FixPlan based on the form snapshot and a list of recommendations.
        """
        raw_steps: list[ExecutionStep] = []
        rollback_steps_map: dict[str, RollbackStep] = {}

        # 1. Translate Recommendations into steps
        for rec in recommendations:
            rec_id = rec.id
            
            # Case A: Missing field recommendations
            if rec.category == "Business" and "missing" in rec.problem.lower():
                # Extract field name from problem description
                # e.g., "Missing recommended business field: 'Receipt Attachment'"
                parts = rec.problem.split("'")
                field_name = parts[1] if len(parts) > 1 else "New Field"
                field_key = field_name.lower().replace(" ", "_")
                
                step_id = self._generate_step_id("add_field", "fields", field_key)
                
                # Forward execution step
                raw_steps.append(ExecutionStep(
                    step_id=step_id,
                    action="add_field",
                    target="fields",
                    payload={
                        "label": field_name,
                        "field_key": field_key,
                        "field_type": "text",
                        "is_required": "required" in rec.suggested_fix.lower()
                    },
                    depends_on=[]
                ))
                
                # Rollback step
                rollback_steps_map[step_id] = RollbackStep(
                    step_id=f"rollback_{step_id}",
                    action="delete_field",
                    target="fields",
                    payload={"field_key": field_key}
                )

            # Case B: UX properties updates (Missing Placeholders / Help Texts)
            elif rec.category == "UX" and "placeholder" in rec.problem.lower():
                # Update placeholder on fields
                # We can target the first field or find target key
                target_key = "fullname"
                for f in form_snapshot.get("fields", []):
                    if not f.get("placeholder"):
                        target_key = f.get("field_key")
                        break
                        
                step_id = self._generate_step_id("update_field", "fields", f"{target_key}_placeholder")
                
                raw_steps.append(ExecutionStep(
                    step_id=step_id,
                    action="update_field",
                    target="fields",
                    payload={
                        "field_key": target_key,
                        "placeholder": "Enter value..."
                    },
                    depends_on=[]
                ))
                
                rollback_steps_map[step_id] = RollbackStep(
                    step_id=f"rollback_{step_id}",
                    action="update_field",
                    target="fields",
                    payload={
                        "field_key": target_key,
                        "placeholder": ""
                    }
                )

            # Case C: Business required overrides (e.g. Employee ID required)
            elif rec.category == "Business" and "employee id" in rec.problem.lower():
                target_key = "employee_id"
                
                step_id = self._generate_step_id("update_field", "fields", f"{target_key}_required")
                
                raw_steps.append(ExecutionStep(
                    step_id=step_id,
                    action="update_field",
                    target="fields",
                    payload={
                        "field_key": target_key,
                        "is_required": True
                    },
                    depends_on=[]
                ))
                
                rollback_steps_map[step_id] = RollbackStep(
                    step_id=f"rollback_{step_id}",
                    action="update_field",
                    target="fields",
                    payload={
                        "field_key": target_key,
                        "is_required": False
                    }
                )

            # Case D: Missing workflows
            elif rec.category == "Workflow" and "missing workflow" in rec.problem.lower():
                step_id = self._generate_step_id("update_workflow", "workflow", "create_default")
                
                raw_steps.append(ExecutionStep(
                    step_id=step_id,
                    action="update_workflow",
                    target="workflow",
                    payload={
                        "name": "Standard Approval Flow",
                        "steps": [
                            {"name": "Manager Review", "step_type": "approval", "assignee_type": "role", "assigned_role": "manager"}
                        ]
                    },
                    depends_on=[]
                ))
                
                rollback_steps_map[step_id] = RollbackStep(
                    step_id=f"rollback_{step_id}",
                    action="update_workflow",
                    target="workflow",
                    payload={"name": "", "steps": []}
                )

            # Case E: Add custom workflow steps
            elif rec.category == "Workflow" and "approval step" in rec.problem.lower():
                # Extract role/step name from problem
                step_name = "HR Audit"
                role_name = "hr"
                
                step_id = self._generate_step_id("update_workflow", "workflow", f"add_{role_name}_step")
                
                # Check if there is a dependency: does it depend on any added fields?
                # e.g., if a step requires auditing receipt files, it depends on creating receipt field!
                depends = []
                for s in raw_steps:
                    if s.action == "add_field" and "receipt" in s.payload.get("field_key", ""):
                        depends.append(s.step_id)
                        
                raw_steps.append(ExecutionStep(
                    step_id=step_id,
                    action="update_workflow",
                    target="workflow",
                    payload={
                        "name": step_name,
                        "step_type": "approval",
                        "assignee_type": "role",
                        "assigned_role": role_name
                    },
                    depends_on=depends
                ))
                
                rollback_steps_map[step_id] = RollbackStep(
                    step_id=f"rollback_{step_id}",
                    action="update_workflow",
                    target="workflow",
                    payload={"remove_step": step_name}
                )

        # 2. Dependency Resolution (Topological Sorting)
        # Build dependency graph
        adj_list: dict[str, list[str]] = {}
        in_degree: dict[str, int] = {}
        steps_dict: dict[str, ExecutionStep] = {}
        
        for s in raw_steps:
            steps_dict[s.step_id] = s
            in_degree[s.step_id] = 0
            adj_list[s.step_id] = []
            
        for s in raw_steps:
            for dep in s.depends_on:
                if dep in adj_list:
                    adj_list[dep].append(s.step_id)
                    in_degree[s.step_id] += 1

        # Kahn's algorithm
        queue = [sid for sid, deg in in_degree.items() if deg == 0]
        sorted_step_ids = []
        
        while queue:
            node = queue.pop(0)
            sorted_step_ids.append(node)
            for neighbor in adj_list[node]:
                in_degree[neighbor] -= 1
                if in_degree[neighbor] == 0:
                    queue.append(neighbor)
                    
        # Fallback if cycles or unresolved elements exist
        if len(sorted_step_ids) != len(raw_steps):
            # Just fallback to original list order to avoid dropping steps
            sorted_steps = raw_steps
        else:
            sorted_steps = [steps_dict[sid] for sid in sorted_step_ids]

        # 3. Generate Rollback Steps
        # Rollbacks must execute in the exact REVERSE order of forward steps
        rollback_steps = []
        for s in reversed(sorted_steps):
            if s.step_id in rollback_steps_map:
                rollback_steps.append(rollback_steps_map[s.step_id])

        # 4. Simulate State Preview
        before_state = copy.deepcopy(form_snapshot)
        after_state = copy.deepcopy(form_snapshot)
        
        for s in sorted_steps:
            action = s.action
            target = s.target
            payload = s.payload
            
            if target == "fields":
                fields_list = after_state.setdefault("fields", [])
                
                if action == "add_field":
                    fields_list.append({
                        "label": payload.get("label"),
                        "field_key": payload.get("field_key"),
                        "field_type": payload.get("field_type", "text"),
                        "is_required": payload.get("is_required", False),
                        "sort_order": len(fields_list) + 1
                    })
                elif action == "update_field":
                    key = payload.get("field_key")
                    for f in fields_list:
                        if f.get("field_key") == key:
                            for k, val in payload.items():
                                if k != "field_key":
                                    f[k] = val
                elif action == "delete_field":
                    key = payload.get("field_key")
                    after_state["fields"] = [f for f in fields_list if f.get("field_key") != key]
                    
            elif target == "workflow":
                # Ensure dictionary structure
                if "workflow" not in after_state or after_state["workflow"] is None:
                    after_state["workflow"] = {"name": "", "steps": []}
                    
                wf = after_state["workflow"]
                
                if action == "update_workflow":
                    if "steps" in payload:
                        wf["name"] = payload.get("name", "Flow")
                        wf["steps"] = payload.get("steps", [])
                    elif "name" in payload:
                        # Append single step if structure requires
                        steps_list = wf.setdefault("steps", [])
                        steps_list.append({
                            "name": payload.get("name"),
                            "step_type": payload.get("step_type"),
                            "assigned_role": payload.get("assigned_role"),
                            "step_order": len(steps_list) + 1
                        })

        # 5. Compute complexity and risk metrics
        complexity = "EASY"
        if len(sorted_steps) > 3 or any(rec.difficulty == "HARD" for rec in recommendations):
            complexity = "HARD"
        elif len(sorted_steps) > 1:
            complexity = "MEDIUM"

        execution_risk = "SAFE"
        if any(s.action == "update_workflow" for s in sorted_steps):
            execution_risk = "HIGH"
        elif any(s.action == "add_rule" for s in sorted_steps):
            execution_risk = "MEDIUM"

        plan_id = f"plan_{self._generate_id([rec.id for rec in recommendations])}"

        return FixPlan(
            plan_id=plan_id,
            recommendation_ids=[rec.id for rec in recommendations],
            complexity=complexity,
            execution_risk=execution_risk,
            reversible=True,
            steps=sorted_steps,
            rollback_steps=rollback_steps,
            preview=StatePreview(
                before_state=before_state,
                after_state=after_state
            )
        )
