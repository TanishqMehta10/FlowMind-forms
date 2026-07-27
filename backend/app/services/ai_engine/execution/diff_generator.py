class DiffGenerator:
    """
    Analyzes before and after form version snapshots to calculate structured diff reports.
    Identifies additions, updates, and deletions in fields, validations, and workflows.
    """
    def __init__(self):
        pass

    def _get_clean_key(self, key: str) -> str:
        return key.split("_")[0] if "_" in key else key

    def generate_diff(self, before: dict, after: dict) -> dict:
        """
        Computes structured differences between two version state snapshots.
        """
        diff = {
            "added_fields": [],
            "updated_fields": [],
            "deleted_fields": [],
            "workflow_changes": [],
            "validation_changes": []
        }

        # 1. Map fields
        before_fields = before.get("fields", [])
        after_fields = after.get("fields", [])

        before_map = {self._get_clean_key(f.get("field_key", "")): f for f in before_fields}
        after_map = {self._get_clean_key(f.get("field_key", "")): f for f in after_fields}

        # Added fields
        for k, f in after_map.items():
            if k not in before_map:
                diff["added_fields"].append({
                    "field_key": f.get("field_key"),
                    "label": f.get("label"),
                    "field_type": f.get("field_type")
                })

        # Deleted fields
        for k, f in before_map.items():
            if k not in after_map:
                diff["deleted_fields"].append({
                    "field_key": f.get("field_key"),
                    "label": f.get("label")
                })

        # Updated fields
        for k, f_after in after_map.items():
            if k in before_map:
                f_before = before_map[k]
                changes = {}
                for attr in ["label", "placeholder", "is_required", "field_type", "default_value"]:
                    if f_before.get(attr) != f_after.get(attr):
                        changes[attr] = {
                            "old": f_before.get(attr),
                            "new": f_after.get(attr)
                        }
                if changes:
                    diff["updated_fields"].append({
                        "field_key": f_after.get("field_key"),
                        "label": f_after.get("label"),
                        "changes": changes
                    })

        # 2. Workflow step changes
        before_wf = before.get("workflow") or {}
        after_wf = after.get("workflow") or {}
        before_steps = before_wf.get("steps", [])
        after_steps = after_wf.get("steps", [])

        before_steps_map = {s.get("name"): s for s in before_steps}
        after_steps_map = {s.get("name"): s for s in after_steps}

        for name, step in after_steps_map.items():
            if name not in before_steps_map:
                diff["workflow_changes"].append({
                    "change_type": "added_step",
                    "step_name": name,
                    "assigned_role": step.get("assigned_role") or step.get("assigned_to_role")
                })

        for name, step in before_steps_map.items():
            if name not in after_steps_map:
                diff["workflow_changes"].append({
                    "change_type": "deleted_step",
                    "step_name": name
                })

        # 3. Rule / Validation Changes
        before_rules = before.get("rules", [])
        after_rules = after.get("rules", [])
        
        # If count or logic changes, report validation differences
        if len(before_rules) != len(after_rules):
            diff["validation_changes"].append({
                "message": f"Conditional rules count updated from {len(before_rules)} to {len(after_rules)}."
            })

        return diff
