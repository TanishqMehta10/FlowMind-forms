from sqlalchemy.orm import Session
from app.models.form import Form
from app.models.form_version import FormVersion
from app.models.field import Field
from app.models.field_option import FieldOption
from app.models.conditional_rule import ConditionalRule
from app.models.workflow import WorkflowDefinition
from app.services.recommendation_providers import get_recommendation_provider


def run_publish_validation(db: Session, form_id: int) -> dict:
    # 1. Fetch form and current active/latest version
    form = db.query(Form).filter(Form.id == form_id).first()
    if not form:
        return {"error": "Form not found"}
        
    version = form.published_version or db.query(FormVersion).filter(FormVersion.form_id == form_id).order_by(FormVersion.version_number.desc()).first()
    if not version:
        return {
            "is_ready": False,
            "readiness_score": 10.0,
            "critical_issues": [{
                "problem": "Missing Form Version",
                "reason": "This form has no version configured.",
                "suggested_fix": "Create version 1 in the builder workspace.",
                "field_label": "Form Structure",
                "category": "technical",
                "priority": "critical",
                "action_data": None
            }],
            "warnings": [],
            "recommendations": []
        }

    fields = db.query(Field).filter(Field.form_version_id == version.id).all()
    if not fields:
        return {
            "is_ready": False,
            "readiness_score": 10.0,
            "critical_issues": [{
                "problem": "Empty Form Version",
                "reason": "This form version contains no fields.",
                "suggested_fix": "Add fields from the toolbox.",
                "field_label": "Form Structure",
                "category": "technical",
                "priority": "critical",
                "action_data": None
            }],
            "warnings": [],
            "recommendations": []
        }

    critical_issues = []
    warnings = []
    recommendations = []

    # A. BLOCKING ISSUES (critical_issues)
    # 1. Option-requiring fields without options
    option_requiring_types = {"dropdown", "select", "radio", "checkbox"}
    for f in fields:
        if f.field_type in option_requiring_types:
            opts = db.query(FieldOption).filter(FieldOption.field_id == f.id).all()
            if not opts:
                # Generate suggested options based on label
                lbl_lower = f.label.lower()
                suggested = []
                if "department" in lbl_lower:
                    suggested = [
                        {"label": "HR", "value": "hr"},
                        {"label": "Finance", "value": "finance"},
                        {"label": "Engineering", "value": "engineering"},
                        {"label": "Sales", "value": "sales"},
                        {"label": "Marketing", "value": "marketing"}
                    ]
                elif "leave" in lbl_lower:
                    suggested = [
                        {"label": "Casual Leave", "value": "casual"},
                        {"label": "Sick Leave", "value": "sick"},
                        {"label": "Annual Leave", "value": "annual"},
                        {"label": "Maternity Leave", "value": "maternity"}
                    ]
                elif "priority" in lbl_lower:
                    suggested = [
                        {"label": "Low", "value": "low"},
                        {"label": "Medium", "value": "medium"},
                        {"label": "High", "value": "high"},
                        {"label": "Critical", "value": "critical"}
                    ]
                elif "role" in lbl_lower:
                    suggested = [
                        {"label": "Admin", "value": "admin"},
                        {"label": "Manager", "value": "manager"},
                        {"label": "HR", "value": "hr"},
                        {"label": "Employee", "value": "employee"}
                    ]
                elif "status" in lbl_lower:
                    suggested = [
                        {"label": "Draft", "value": "draft"},
                        {"label": "Pending", "value": "pending"},
                        {"label": "Approved", "value": "approved"},
                        {"label": "Rejected", "value": "rejected"}
                    ]
                elif "country" in lbl_lower:
                    suggested = [
                        {"label": "USA", "value": "usa"},
                        {"label": "Canada", "value": "canada"},
                        {"label": "UK", "value": "uk"},
                        {"label": "Germany", "value": "germany"},
                        {"label": "India", "value": "india"},
                        {"label": "Australia", "value": "australia"}
                    ]
                else:
                    suggested = [
                        {"label": "Option 1", "value": "option_1"},
                        {"label": "Option 2", "value": "option_2"}
                    ]

                critical_issues.append({
                    "problem": f"Field '{f.label}' Requires Options",
                    "reason": f"Dropdown choices validation requires options before publishing.",
                    "suggested_fix": f"Add recommended options: " + ", ".join([o["label"] for o in suggested]),
                    "field_label": f.label,
                    "field_key": f.field_key,
                    "category": "technical",
                    "priority": "critical",
                    "action_data": {
                        "fix_type": "add_options",
                        "field_id": f.id,
                        "field_key": f.field_key,
                        "options": suggested
                    }
                })

    # 2. Duplicate field keys
    field_keys = [f.field_key for f in fields]
    if len(field_keys) != len(set(field_keys)):
        seen = set()
        duplicates = [x for x in field_keys if x in seen or seen.add(x)]
        for dk in duplicates:
            dup_field = next(f for f in fields if f.field_key == dk)
            critical_issues.append({
                "problem": "Duplicate Field Key",
                "reason": f"Multiple fields share the key '{dk}'. Keys must be unique.",
                "suggested_fix": f"Rename the field key of '{dup_field.label}' to prevent API clashes.",
                "field_label": dup_field.label,
                "field_key": dup_field.field_key,
                "category": "technical",
                "priority": "critical",
                "action_data": {
                    "fix_type": "apply_metadata",
                    "updates": [
                        {
                            "field_key": dup_field.field_key,
                            "field_key_new": f"{dup_field.field_key}_unique"
                        }
                    ]
                }
            })

    # 3. Invalid conditional rules / broken references
    rules = db.query(ConditionalRule).filter(
        ConditionalRule.form_version_id == version.id,
        ConditionalRule.is_active == True
    ).all()
    field_ids_set = {f.id for f in fields}
    for r in rules:
        if r.source_field_id not in field_ids_set or r.target_field_id not in field_ids_set:
            critical_issues.append({
                "problem": "Invalid Conditional Rule",
                "reason": "This validation rule references a field that does not exist in the version.",
                "suggested_fix": "Remove or update the conditional rule configuration.",
                "field_label": "Conditional Rules",
                "category": "technical",
                "priority": "critical",
                "action_data": {
                    "fix_type": "remove_rule",
                    "rule_id": r.id
                }
            })

    # B. RECOMMENDATIONS (warnings)
    # 4. Missing email validation
    for f in fields:
        if "email" in f.field_key.lower() or "email" in f.label.lower():
            if not f.is_required or not f.placeholder:
                warnings.append({
                    "problem": f"Missing Validation for '{f.label}'",
                    "reason": "Text fields containing emails without format checking receive invalid responses.",
                    "suggested_fix": "Apply format validations and make it required.",
                    "field_label": f.label,
                    "field_key": f.field_key,
                    "category": "technical",
                    "priority": "high",
                    "action_data": {
                        "fix_type": "apply_metadata",
                        "updates": [{
                            "field_key": f.field_key,
                            "placeholder": "name@company.com",
                            "is_required": True
                        }]
                    }
                })

    # 5. Missing upload restrictions
    for f in fields:
        if f.field_type == "file":
            if not f.placeholder or "Allowed" not in (f.placeholder or ""):
                warnings.append({
                    "problem": f"Missing Upload Restrictions on '{f.label}'",
                    "reason": "Unrestricted file fields pose a threat from malicious binaries.",
                    "suggested_fix": "Apply strict allowed extension constraints (.pdf, .jpg) and set maximum upload file sizes to 10MB.",
                    "field_label": f.label,
                    "field_key": f.field_key,
                    "category": "technical",
                    "priority": "high",
                    "action_data": {
                        "fix_type": "apply_metadata",
                        "updates": [{
                            "field_key": f.field_key,
                            "placeholder": "Allowed: PDF, DOC, DOCX, PNG, JPG, JPEG (Max 10MB)"
                        }]
                    }
                })

    # 6. Missing privacy consent checkbox
    has_consent = any("consent" in f.field_key.lower() or "agree" in f.field_key.lower() or "privacy" in f.label.lower() for f in fields)
    if not has_consent:
        warnings.append({
            "problem": "Missing Privacy Consent Checkbox",
            "reason": "GDPR compliance requires active consent checkbox for storing personal data.",
            "suggested_fix": "Add a required checkbox field for Privacy Policy agreements.",
            "field_label": "GDPR Compliance",
            "category": "technical",
            "priority": "high",
            "action_data": {
                "fix_type": "add_field",
                "action_data": {
                    "label": "I agree to the Privacy Policy.",
                    "field_key": "privacy_consent",
                    "field_type": "checkbox",
                    "is_required": True,
                    "placeholder": "Required agreement link to Privacy Policy",
                    "options": [{"label": "I agree", "value": "agree"}]
                }
            }
        })

    # 7. Missing workflow routing
    wf_def = db.query(WorkflowDefinition).filter(
        WorkflowDefinition.form_id == form_id,
        WorkflowDefinition.is_active == True
    ).order_by(WorkflowDefinition.version_number.desc()).first()
    if not wf_def or not wf_def.steps:
        # Get recommended workflow steps based on form title
        provider = get_recommendation_provider(form.title, form.description)
        steps = []
        from app.services.recommendation_providers import (
            LeaveRecommendationProvider,
            VendorRecommendationProvider,
            ExpenseRecommendationProvider,
            RecruitmentRecommendationProvider,
            HospitalRecommendationProvider
        )
        if isinstance(provider, LeaveRecommendationProvider):
            steps = [
                {"name": "Line Manager Approval", "step_type": "approval", "assigned_to_role": "manager", "sort_order": 1},
                {"name": "HR Compliance Audit", "step_type": "approval", "assigned_to_role": "hr", "sort_order": 2}
            ]
        elif isinstance(provider, VendorRecommendationProvider):
            steps = [
                {"name": "Procurement Review", "step_type": "approval", "assigned_to_role": "procurement", "sort_order": 1},
                {"name": "Legal Sign-off", "step_type": "approval", "assigned_to_role": "legal", "sort_order": 2}
            ]
        elif isinstance(provider, ExpenseRecommendationProvider):
            steps = [
                {"name": "Manager Audit", "step_type": "approval", "assigned_to_role": "manager", "sort_order": 1},
                {"name": "Finance Release", "step_type": "approval", "assigned_to_role": "finance", "sort_order": 2}
            ]
        else:
            steps = [
                {"name": "Supervisor Verification", "step_type": "approval", "assigned_to_role": "manager", "sort_order": 1}
            ]
            
        critical_issues.append({
            "problem": "Missing Workflow Routing Steps",
            "reason": "This form cannot be published because no workflow has been configured.",
            "suggested_fix": "Configure AI-generated multi-stage approval steps.",
            "field_label": "Approval Workflow",
            "category": "workflow",
            "priority": "critical",
            "action_data": {
                "fix_type": "add_workflow",
                "steps": steps
            }
        })

    # C. OPTIONAL UX & ACCESSIBILITY (recommendations)
    # Check placeholders coverage
    for f in fields:
        if not f.placeholder and f.field_type not in ["divider", "paragraph"]:
            recommendations.append({
                "problem": f"Missing Placeholder for '{f.label}'",
                "reason": "Inputs without visual templates are confusing for user navigation.",
                "suggested_fix": "Add a sample placeholder guide.",
                "field_label": f.label,
                "field_key": f.field_key,
                "category": "best_practices",
                "priority": "low",
                "action_data": {
                    "fix_type": "apply_metadata",
                    "updates": [{
                        "field_key": f.field_key,
                        "placeholder": f"Enter {f.label.lower()}"
                    }]
                }
            })

    # Calculate overall readiness score
    score = 100.0
    score -= len(critical_issues) * 20.0
    score -= len(warnings) * 8.0
    score -= len(recommendations) * 4.0
    score = max(10.0, min(100.0, score))

    is_ready = len(critical_issues) == 0

    return {
        "is_ready": is_ready,
        "readiness_score": round(score, 1),
        "critical_issues": critical_issues,
        "warnings": warnings,
        "recommendations": recommendations
    }
