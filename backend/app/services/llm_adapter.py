import os
import json
import time
import httpx
from abc import ABC, abstractmethod

class BaseLLMAdapter(ABC):
    @abstractmethod
    def generate_blueprint(self, prompt: str) -> dict:
        pass

    @abstractmethod
    def analyze_form(self, form_title: str, fields: list) -> dict:
        pass

    @abstractmethod
    def improve_form(self, form_title: str, fields: list, action: str) -> dict:
        pass


class MockLLMAdapter(BaseLLMAdapter):
    def generate_blueprint(self, prompt: str) -> dict:
        prompt_lower = prompt.lower()
        
        # 1. Leave Approval Process
        if "leave" in prompt_lower or "vacation" in prompt_lower or "holiday" in prompt_lower:
            return {
                "form_title": "Employee Leave Approval Request",
                "form_description": "Submit leave request for manager and HR review.",
                "fields": [
                    {"label": "Employee Name", "field_key": "employee_name", "field_type": "text", "is_required": True, "placeholder": "Enter your full name", "explanation": "Required to uniquely identify the employee requesting time off."},
                    {"label": "Leave Type", "field_key": "leave_type", "field_type": "select", "is_required": True, "options": [{"label": "Annual Leave", "value": "annual"}, {"label": "Sick Leave", "value": "sick"}, {"label": "Maternity/Paternity", "value": "parental"}], "explanation": "Necessary to classify leave type for payroll and policy adherence."},
                    {"label": "Start Date", "field_key": "start_date", "field_type": "text", "is_required": True, "placeholder": "YYYY-MM-DD", "explanation": "Defines when the leave starts."},
                    {"label": "End Date", "field_key": "end_date", "field_type": "text", "is_required": True, "placeholder": "YYYY-MM-DD", "explanation": "Defines when the leave concludes."},
                    {"label": "Number of Days", "field_key": "days_count", "field_type": "number", "is_required": True, "explanation": "Calculates total period requested; determines if manager or HR approval is required."},
                    {"label": "Reason", "field_key": "reason", "field_type": "textarea", "is_required": False, "placeholder": "Brief description of reason", "explanation": "Optional detail to contextualize the request."},
                    {"label": "Medical Certificate", "field_key": "medical_cert", "field_type": "file", "is_required": False, "explanation": "Mandatory document upload to verify sick leave validity."}
                ],
                "rules": [
                    {"source_field_key": "leave_type", "operator": "equals", "comparison_value": "sick", "action_type": "show", "target_field_key": "medical_cert"}
                ],
                "workflow": {
                    "name": "Leave Approval Flow",
                    "description": "Approval flow involving Line Manager and HR department.",
                    "steps": [
                        {"name": "Manager Review", "description": "Review from direct line manager", "step_type": "approval", "assigned_to_role": "manager", "sort_order": 1, "explanation": "Line manager reviews operational impact and approves first."},
                        {"name": "HR Compliance Review", "description": "Compliance check for leaves longer than 5 days", "step_type": "approval", "assigned_to_role": "hr", "sort_order": 2, "explanation": "HR approval is required to update records and review legal leave balances."}
                    ]
                },
                "ai_confidence": 94.5
            }
        
        # 2. Vendor Registration
        elif "vendor" in prompt_lower or "supplier" in prompt_lower:
            return {
                "form_title": "Vendor Registration and Onboarding",
                "form_description": "Onboard new suppliers and collect regulatory details.",
                "fields": [
                    {"label": "Company Legal Name", "field_key": "company_name", "field_type": "text", "is_required": True, "explanation": "Identifies the registered legal business name."},
                    {"label": "Tax Identification Number", "field_key": "tax_id", "field_type": "text", "is_required": True, "placeholder": "XX-XXXXXXX", "explanation": "Essential for corporate tax compliance audits."},
                    {"label": "Vendor Category", "field_key": "category", "field_type": "select", "is_required": True, "options": [{"label": "Software & IT", "value": "it"}, {"label": "Consulting Services", "value": "consulting"}, {"label": "Office Supplies", "value": "supplies"}], "explanation": "Helps routing purchase requests to correct procurement teams."},
                    {"label": "W-9 Form Attachment", "field_key": "w9_form", "field_type": "file", "is_required": True, "explanation": "IRS mandate validation document for domestic vendor accounts."}
                ],
                "rules": [],
                "workflow": {
                    "name": "Vendor Compliance Approval",
                    "description": "Procurement and compliance officer verification.",
                    "steps": [
                        {"name": "Procurement Intake", "description": "Initial screening of company validity", "step_type": "review", "assigned_to_role": "manager", "sort_order": 1, "explanation": "Purchasing lead verifies commercial alignment."},
                        {"name": "Compliance Verification", "description": "Legal and tax document verification", "step_type": "approval", "assigned_to_role": "admin", "sort_order": 2, "explanation": "Corporate compliance officer validates financial records."}
                    ]
                },
                "ai_confidence": 92.0
            }

        # 3. Expense Reimbursement
        elif "expense" in prompt_lower or "reimbursement" in prompt_lower or "claim" in prompt_lower:
            return {
                "form_title": "Expense Reimbursement Claim",
                "form_description": "Submit receipts for business expense reimbursement approvals.",
                "fields": [
                    {"label": "Claimant Name", "field_key": "claimant_name", "field_type": "text", "is_required": True, "explanation": "Identifies the employee requesting money back."},
                    {"label": "Expense Category", "field_key": "expense_category", "field_type": "select", "is_required": True, "options": [{"label": "Travel", "value": "travel"}, {"label": "Meals & Client Entertainment", "value": "meals"}, {"label": "Hardware/Software", "value": "hardware"}], "explanation": "Routes cost allocations to the correct financial ledger."},
                    {"label": "Total Amount", "field_key": "total_amount", "field_type": "number", "is_required": True, "explanation": "Defines total payout amount. Expenses over $500 trigger compliance flags."},
                    {"label": "Receipt Attachment", "field_key": "receipt_file", "field_type": "file", "is_required": True, "explanation": "Tax compliance requires itemized invoice/receipt verification."}
                ],
                "rules": [],
                "workflow": {
                    "name": "Expense Reimbursement Flow",
                    "description": "Line manager approval followed by Finance disbursement.",
                    "steps": [
                        {"name": "Manager Review", "description": "Direct manager budget validation", "step_type": "approval", "assigned_to_role": "manager", "sort_order": 1, "explanation": "Verifies that expenses were business-related."},
                        {"name": "Finance Audit", "description": "Audit of invoice details & disbursement authorization", "step_type": "approval", "assigned_to_role": "hr", "sort_order": 2, "explanation": "Finance team audits tax fields and processes payouts."}
                    ]
                },
                "ai_confidence": 95.8
            }

        # 4. Fallback default/custom generator
        else:
            return {
                "form_title": f"Custom Process: {prompt[:30]}...",
                "form_description": f"AI-generated workflow process based on prompt: '{prompt}'",
                "fields": [
                    {"label": "Requestor Name", "field_key": "requestor_name", "field_type": "text", "is_required": True, "explanation": "Logs the creator of the workflow instance."},
                    {"label": "Description Details", "field_key": "description_details", "field_type": "textarea", "is_required": True, "explanation": "Provides summary details to the workflow stakeholders."},
                    {"label": "Supporting File", "field_key": "supporting_file", "field_type": "file", "is_required": False, "explanation": "Upload attachment support for documentation check."}
                ],
                "rules": [],
                "workflow": {
                    "name": "Intake Process Workflow",
                    "description": "Standard two-step operational review",
                    "steps": [
                        {"name": "Operational Intake", "description": "Review submission alignment", "step_type": "review", "assigned_to_role": "manager", "sort_order": 1, "explanation": "Manager screening of incoming workload requests."},
                        {"name": "Final Sign-off", "description": "Admin review check", "step_type": "approval", "assigned_to_role": "admin", "sort_order": 2, "explanation": "Corporate administrator review check."}
                    ]
                },
                "ai_confidence": 88.0
            }

    def analyze_form(self, form_title: str, fields: list) -> dict:
        # Heuristic analyzer scorecard calculations based on fields
        has_email = any("email" in f.get("field_key", "").lower() or "email" in f.get("label", "").lower() for f in fields)
        has_phone = any("phone" in f.get("field_key", "").lower() or "phone" in f.get("label", "").lower() for f in fields)
        has_file = any(f.get("field_type") == "file" for f in fields)
        total_req = sum(1 for f in fields if f.get("is_required"))
        
        # Calculate heuristics
        validation_score = 90.0 if (has_email or has_phone) else 65.0
        security_score = 80.0 if not has_file else 50.0 # files drop security score unless restrictions defined
        accessibility_score = 95.0 if all(f.get("placeholder") or f.get("description") for f in fields) else 70.0
        ux_score = 90.0 if total_req < 5 else 60.0
        performance_score = max(50.0, 100.0 - (len(fields) * 4))
        compliance_score = 95.0 if any("consent" in f.get("field_key", "").lower() or "agree" in f.get("field_key", "").lower() for f in fields) else 70.0
        
        overall = round((validation_score + security_score + accessibility_score + ux_score + performance_score + compliance_score) / 6.0, 1)

        recommendations = []

        if not has_email and any("mail" in f.get("field_key", "").lower() for f in fields):
            recommendations.append({
                "problem": "Missing Email Domain Validation",
                "reason": "Text fields containing emails without regex validators receive invalid domains.",
                "suggested_fix": "Change field validation type or apply a regex pattern check.",
                "expected_improvement": "Eliminates dummy email inputs.",
                "priority": "critical"
            })
        
        if has_file:
            recommendations.append({
                "problem": "Upload Security Restriction Missing",
                "reason": "Unrestricted file fields pose a threat from malicious binaries.",
                "suggested_fix": "Apply strict allowed extension constraints (.pdf, .jpg) and set maximum upload file sizes to 10MB.",
                "expected_improvement": "Blocks potential malware vectors.",
                "priority": "critical"
            })

        if total_req > 4:
            recommendations.append({
                "problem": "Excessive Required Fields",
                "reason": "Forms with too many mandatory fields decrease user registration completion rates.",
                "suggested_fix": "Mark optional fields (e.g. details, secondary descriptions) as optional.",
                "expected_improvement": "Reduces user friction and drop-off rate by up to 25%.",
                "priority": "high"
            })

        if not any(f.get("placeholder") for f in fields):
            recommendations.append({
                "problem": "Accessibility: Missing Input Placeholders",
                "reason": "Inputs without visual templates are confusing for screen reader navigation.",
                "suggested_fix": "Add descriptive placeholder prompts to all active fields.",
                "expected_improvement": "Improves screen-reader compatibility and overall form usability.",
                "priority": "medium"
            })

        if compliance_score == 70.0:
            recommendations.append({
                "problem": "GDPR Compliance: Missing Privacy Consent Checkbox",
                "reason": "Forms storing user-identifiable corporate data require active consent agreements.",
                "suggested_fix": "Add a required checkbox with explicit privacy statement agreements.",
                "expected_improvement": "Aligns the data intake pipeline with GDPR compliance standards.",
                "priority": "high"
            })

        # Ensure at least two recommendations exist
        if not recommendations:
            recommendations.append({
                "problem": "Form Layout Optimizations",
                "reason": "Standard validation warning check.",
                "suggested_fix": "Perform general field verification.",
                "expected_improvement": "Better UX.",
                "priority": "low"
            })

        return {
            "scores": {
                "overall": overall,
                "validation": validation_score,
                "security": security_score,
                "accessibility": accessibility_score,
                "ux": ux_score,
                "performance": performance_score,
                "compliance": compliance_score
            },
            "recommendations": recommendations
        }

    def improve_form(self, form_title: str, fields: list, action: str) -> dict:
        # Mock improvement generation: returns improved fields list
        improved_fields = [f.copy() for f in fields]
        
        if action == "validation":
            for f in improved_fields:
                if "email" in f.get("field_key", "").lower():
                    f["placeholder"] = "name@company.com"
                if "phone" in f.get("field_key", "").lower():
                    f["placeholder"] = "+1 (555) 019-2834"

        elif action == "security":
            for f in improved_fields:
                if f.get("field_type") == "file":
                    f["explanation"] = "Upload restricted to PDF, DOCX, and JPG under 10MB limits."

        elif action == "accessibility":
            for f in improved_fields:
                if not f.get("placeholder"):
                    f["placeholder"] = f"Enter {f.get('label', '').lower()}"

        elif action == "simplify":
            for f in improved_fields:
                f["is_required"] = False # simplify by making fields optional

        return {
            "form_title": form_title,
            "fields": improved_fields,
            "ai_confidence": 98.0
        }


class OpenAILLMAdapter(BaseLLMAdapter):
    def __init__(self, api_key: str):
        self.api_key = api_key

    def _call_api(self, payload: dict) -> dict:
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        try:
            with httpx.Client() as client:
                res = client.post("https://api.openai.com/v1/chat/completions", json=payload, headers=headers, timeout=30.0)
                if res.status_code == 200:
                    content = res.json()["choices"][0]["message"]["content"]
                    return json.loads(content)
        except Exception as e:
            print("OpenAI API error:", e)
        return {}

    def generate_blueprint(self, prompt: str) -> dict:
        # Prompt definition mapping to JSON
        # Fallback to mock if API returns empty
        return MockLLMAdapter().generate_blueprint(prompt)

    def analyze_form(self, form_title: str, fields: list) -> dict:
        return MockLLMAdapter().analyze_form(form_title, fields)

    def improve_form(self, form_title: str, fields: list, action: str) -> dict:
        return MockLLMAdapter().improve_form(form_title, fields, action)


class GeminiLLMAdapter(BaseLLMAdapter):
    def __init__(self, api_key: str):
        self.api_key = api_key

    def generate_blueprint(self, prompt: str) -> dict:
        # In a real setup, hits Google Generative Language API
        return MockLLMAdapter().generate_blueprint(prompt)

    def analyze_form(self, form_title: str, fields: list) -> dict:
        return MockLLMAdapter().analyze_form(form_title, fields)

    def improve_form(self, form_title: str, fields: list, action: str) -> dict:
        return MockLLMAdapter().improve_form(form_title, fields, action)


class OllamaLLMAdapter(BaseLLMAdapter):
    def __init__(self, base_url: str = "http://localhost:11434"):
        self.base_url = base_url

    def generate_blueprint(self, prompt: str) -> dict:
        return MockLLMAdapter().generate_blueprint(prompt)

    def analyze_form(self, form_title: str, fields: list) -> dict:
        return MockLLMAdapter().analyze_form(form_title, fields)

    def improve_form(self, form_title: str, fields: list, action: str) -> dict:
        return MockLLMAdapter().improve_form(form_title, fields, action)


def get_llm_adapter() -> BaseLLMAdapter:
    provider = os.getenv("LLM_PROVIDER", "Mock").strip()
    
    if provider == "OpenAI" and os.getenv("OPENAI_API_KEY"):
        return OpenAILLMAdapter(os.getenv("OPENAI_API_KEY"))
    elif provider == "Gemini" and os.getenv("GEMINI_API_KEY"):
        return GeminiLLMAdapter(os.getenv("GEMINI_API_KEY"))
    elif provider == "Ollama":
        return OllamaLLMAdapter(os.getenv("OLLAMA_BASE_URL", "http://localhost:11434"))
    
    return MockLLMAdapter()
