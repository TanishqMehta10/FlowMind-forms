from app.services.ai_engine.rules import DeterministicRuleEngine

class SemanticContextBuilder:
    """
    Transforms raw form snapshot JSON into a structured, highly dense business context.
    Encapsulates statistics, fields metadata, workflow steps, conditional logic rules,
    and deterministic Rule Engine findings.
    """
    def __init__(self):
        self.rule_engine = DeterministicRuleEngine()

    def build_context(self, form_snapshot: dict) -> str:
        """
        Builds a structured context string summarizing the form snapshot.
        """
        title = form_snapshot.get("title", "Untitled Form")
        desc = form_snapshot.get("description", "No description provided.")
        fields = form_snapshot.get("fields", [])
        rules = form_snapshot.get("rules", [])
        workflow = form_snapshot.get("workflow")

        # 1. Compute Statistics
        total_fields = len(fields)
        req_fields = sum(1 for f in fields if f.get("is_required", False))
        choice_fields = sum(1 for f in fields if f.get("field_type") in {"select", "radio", "checkbox"})
        wf_steps_count = len(workflow.get("steps", [])) if (workflow and workflow.get("steps")) else 0

        # 2. Run Deterministic Rule Engine
        rule_violations = self.rule_engine.analyze(form_snapshot)
        violations_str = ""
        if rule_violations:
            violations_str = "\n".join([
                f"- [{v.severity}] {v.problem}: {v.explanation} (Fix: {v.suggested_fix})"
                for v in rule_violations
            ])
        else:
            violations_str = "None detected."

        # 3. Format fields list
        fields_lines = []
        for f in fields:
            req_str = "Required" if f.get("is_required") else "Optional"
            placeholder = f.get("placeholder") or "None"
            opts_str = ""
            if f.get("options"):
                opts_str = f" | Options: {', '.join([o.get('label') or o.get('value') for o in f['options']])}"
            fields_lines.append(
                f"- Field: {f.get('label')} (Key: {f.get('field_key')}) | Type: {f.get('field_type')} | {req_str} | Placeholder: {placeholder}{opts_str}"
            )
        fields_str = "\n".join(fields_lines) if fields_lines else "No fields defined."

        # 4. Format workflow steps
        wf_lines = []
        if workflow:
            steps = workflow.get("steps", [])
            for s in steps:
                order = s.get("sort_order") or s.get("step_order") or 1
                role = s.get("assigned_to_role") or s.get("assigned_role") or "unassigned"
                wf_lines.append(
                    f"  - Step {order}: {s.get('name')} | Type: {s.get('step_type')} | Assigned Role: {role}"
                )
            wf_str = f"Name: {workflow.get('name')}\n" + "\n".join(wf_lines)
        else:
            wf_str = "None configured."

        # 5. Format conditional logic rules
        logic_lines = []
        for r in rules:
            logic_lines.append(
                f"  - IF field '{r.get('source_field_key')}' {r.get('operator')} '{r.get('comparison_value')}' THEN {r.get('action_type')} field '{r.get('target_field_key')}'"
            )
        logic_str = "\n".join(logic_lines) if logic_lines else "None configured."

        # 6. Assemble context template
        context = (
            f"=== BUSINESS FORM STRUCTURE snapshot ===\n"
            f"Form Title: {title}\n"
            f"Description: {desc}\n\n"
            f"--- Statistics ---\n"
            f"- Total Fields: {total_fields}\n"
            f"- Required Fields: {req_fields}\n"
            f"- Multiple Choice Fields: {choice_fields}\n"
            f"- Workflow Steps: {wf_steps_count}\n\n"
            f"--- Field List ---\n"
            f"{fields_str}\n\n"
            f"--- Conditional Logic ---\n"
            f"{logic_str}\n\n"
            f"--- Existing Workflow ---\n"
            f"{wf_str}\n\n"
            f"--- Deterministic Rule Violations Found ---\n"
            f"{violations_str}\n"
            f"========================================="
        )
        return context
