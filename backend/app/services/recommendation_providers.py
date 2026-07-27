from abc import ABC, abstractmethod
from typing import List, Dict, Any

class BaseRecommendationProvider(ABC):
    @abstractmethod
    def get_provider_name(self) -> str:
        pass

    @abstractmethod
    def get_recommended_fields(self) -> List[Dict[str, Any]]:
        pass

    @abstractmethod
    def get_workflow_recommendations(self, workflow_steps_count: int) -> List[Dict[str, Any]]:
        pass


class LeaveRecommendationProvider(BaseRecommendationProvider):
    def get_provider_name(self) -> str:
        return "Employee Leave Approval"

    def get_recommended_fields(self) -> List[Dict[str, Any]]:
        return [
            {
                "label": "Employee ID",
                "field_key": "employee_id",
                "field_type": "text",
                "placeholder": "e.g. EMP-10024",
                "is_required": True,
                "reason": "Uniquely identifies employees requesting time off.",
                "expected_improvement": "Eliminates naming collisions and allows correct directory lookup.",
                "priority": "high",
                "score_impact": 15.0
            },
            {
                "label": "Department",
                "field_key": "department",
                "field_type": "select",
                "is_required": True,
                "options": [{"label": "Engineering", "value": "eng"}, {"label": "HR", "value": "hr"}, {"label": "Sales", "value": "sales"}],
                "reason": "Required for workflow routing rules based on cost centers.",
                "expected_improvement": "Enables automated routing of approval tickets to direct managers.",
                "priority": "high",
                "score_impact": 12.0
            },
            {
                "label": "Leave Type",
                "field_key": "leave_type",
                "field_type": "select",
                "is_required": True,
                "options": [{"label": "Annual", "value": "annual"}, {"label": "Sick", "value": "sick"}, {"label": "Maternity", "value": "maternity"}],
                "reason": "Differentiates type of leave for policy validation.",
                "expected_improvement": "Automatically enforces corporate medical certificates or holiday balances.",
                "priority": "high",
                "score_impact": 10.0
            },
            {
                "label": "Total Leave Days",
                "field_key": "leave_days",
                "field_type": "number",
                "is_required": True,
                "reason": "Number of days requested; used in logic rules.",
                "expected_improvement": "Allows the conditional rule engine to automatically inject HR review for requests longer than 5 days.",
                "priority": "high",
                "score_impact": 15.0
            },
            {
                "label": "Medical Certificate",
                "field_key": "medical_cert",
                "field_type": "file",
                "is_required": False,
                "reason": "Required supporting file attachment for compliance verification during sick leaves.",
                "expected_improvement": "Satisfies medical compliance checks.",
                "priority": "medium",
                "score_impact": 8.0
            }
        ]

    def get_workflow_recommendations(self, workflow_steps_count: int) -> List[Dict[str, Any]]:
        recs = []
        if workflow_steps_count == 0:
            recs.append({
                "problem": "Missing Approval Workflow",
                "reason": "Leave requests must be signed off by a manager to avoid scheduling gaps.",
                "suggested_fix": "Add a Line Manager approval step.",
                "expected_improvement": "Aligns leave requests with team calendar planning.",
                "priority": "critical"
            })
        elif workflow_steps_count < 2:
            recs.append({
                "problem": "Missing HR Compliance Check",
                "reason": "Leaves of high duration must be audited by HR after manager sign-off.",
                "suggested_fix": "Add a second sequential approval step assigned to the HR role.",
                "expected_improvement": "Enforces corporate policy reviews.",
                "priority": "medium"
            })
        return recs


class VendorRecommendationProvider(BaseRecommendationProvider):
    def get_provider_name(self) -> str:
        return "Vendor Registration"

    def get_recommended_fields(self) -> List[Dict[str, Any]]:
        return [
            {
                "label": "Company Legal Name",
                "field_key": "company_name",
                "field_type": "text",
                "is_required": True,
                "reason": "Corporate registration identity.",
                "expected_improvement": "Verifies company against global trade compliance registries.",
                "priority": "high",
                "score_impact": 20.0
            },
            {
                "label": "GST Number",
                "field_key": "gst_number",
                "field_type": "text",
                "is_required": True,
                "reason": "Tax regulatory identifier for trade invoice clearance.",
                "expected_improvement": "Satisfies statutory tax compliance audit checkpoints.",
                "priority": "high",
                "score_impact": 15.0
            },
            {
                "label": "Bank Details",
                "field_key": "bank_details",
                "field_type": "textarea",
                "is_required": True,
                "reason": "Financial routing detail for direct deposits.",
                "expected_improvement": "Automates payables disbursements.",
                "priority": "high",
                "score_impact": 15.0
            },
            {
                "label": "Business Registration Document",
                "field_key": "business_doc",
                "field_type": "file",
                "is_required": True,
                "reason": "Verifies vendor validity and corporate filing status.",
                "expected_improvement": "Mitigates vendor onboarding fraud risks.",
                "priority": "high",
                "score_impact": 15.0
            }
        ]

    def get_workflow_recommendations(self, workflow_steps_count: int) -> List[Dict[str, Any]]:
        recs = []
        if workflow_steps_count < 2:
            recs.append({
                "problem": "Missing Procurement Audit Chain",
                "reason": "Vendors require distinct commercial validation and compliance officer sign-offs.",
                "suggested_fix": "Add a Procurement Manager review step followed by a Legal compliance officer approval.",
                "expected_improvement": "Reduces legal compliance liabilities.",
                "priority": "critical"
            })
        return recs


class ExpenseRecommendationProvider(BaseRecommendationProvider):
    def get_provider_name(self) -> str:
        return "Expense Claim"

    def get_recommended_fields(self) -> List[Dict[str, Any]]:
        return [
            {
                "label": "Expense Category",
                "field_key": "expense_category",
                "field_type": "select",
                "is_required": True,
                "options": [{"label": "Travel", "value": "travel"}, {"label": "Meals", "value": "meals"}, {"label": "Software/Hardware", "value": "it"}],
                "reason": "Routes claims to correct ledger accounts.",
                "expected_improvement": "Simplifies corporate bookkeeping categorization.",
                "priority": "high",
                "score_impact": 15.0
            },
            {
                "label": "Amount",
                "field_key": "amount",
                "field_type": "number",
                "is_required": True,
                "reason": "Numeric value of the claim.",
                "expected_improvement": "Used in budget limits checks.",
                "priority": "high",
                "score_impact": 20.0
            },
            {
                "label": "Receipt Upload",
                "field_key": "receipt_upload",
                "field_type": "file",
                "is_required": True,
                "reason": "Statutory audit proof of transaction.",
                "expected_improvement": "Complies with national tax deduction audits.",
                "priority": "high",
                "score_impact": 20.0
            }
        ]

    def get_workflow_recommendations(self, workflow_steps_count: int) -> List[Dict[str, Any]]:
        recs = []
        if workflow_steps_count < 2:
            recs.append({
                "problem": "Missing Finance Audit Stage",
                "reason": "Expense requests must have a direct manager budget check and a finance payout gate.",
                "suggested_fix": "Add manager review step followed by a Finance disbursement approval step.",
                "expected_improvement": "Guarantees receipts align with corporate expenses policies before payout.",
                "priority": "critical"
            })
        return recs


class RecruitmentRecommendationProvider(BaseRecommendationProvider):
    def get_provider_name(self) -> str:
        return "Job Application"

    def get_recommended_fields(self) -> List[Dict[str, Any]]:
        return [
            {
                "label": "Resume Upload",
                "field_key": "resume_file",
                "field_type": "file",
                "is_required": True,
                "reason": "Collect candidate work credentials and history.",
                "expected_improvement": "Provides baseline applicant profiles for screening.",
                "priority": "high",
                "score_impact": 25.0
            },
            {
                "label": "LinkedIn Profile URL",
                "field_key": "linkedin_url",
                "field_type": "text",
                "is_required": False,
                "reason": "Verify candidate background networks.",
                "expected_improvement": "Speeds up recruiting screening.",
                "priority": "medium",
                "score_impact": 10.0
            },
            {
                "label": "Expected Salary",
                "field_key": "expected_salary",
                "field_type": "number",
                "is_required": False,
                "reason": "Determine budget compliance prior to interview.",
                "expected_improvement": "Eliminates budget mismatch drops in later stages.",
                "priority": "medium",
                "score_impact": 10.0
            }
        ]

    def get_workflow_recommendations(self, workflow_steps_count: int) -> List[Dict[str, Any]]:
        recs = []
        if workflow_steps_count < 1:
            recs.append({
                "problem": "Missing Hiring Manager Review",
                "reason": "Job candidates require team lead evaluations.",
                "suggested_fix": "Add a Hiring Manager screening step.",
                "expected_improvement": "Saves operational hiring time.",
                "priority": "high"
            })
        return recs


class HospitalRecommendationProvider(BaseRecommendationProvider):
    def get_provider_name(self) -> str:
        return "Hospital Patient Admission"

    def get_recommended_fields(self) -> List[Dict[str, Any]]:
        return [
            {
                "label": "Patient ID",
                "field_key": "patient_id",
                "field_type": "text",
                "is_required": True,
                "reason": "Link admission details with patient records.",
                "expected_improvement": "Avoids patient identity confusion and medical record duplicates.",
                "priority": "high",
                "score_impact": 20.0
            },
            {
                "label": "Blood Group",
                "field_key": "blood_group",
                "field_type": "select",
                "is_required": True,
                "options": [{"label": "O+", "value": "op"}, {"label": "A+", "value": "ap"}, {"label": "B+", "value": "bp"}, {"label": "AB+", "value": "abp"}],
                "reason": "Critical blood matching parameter during operations.",
                "expected_improvement": "Crucial patient emergency detail.",
                "priority": "high",
                "score_impact": 20.0
            },
            {
                "label": "Known Allergies",
                "field_key": "allergies",
                "field_type": "textarea",
                "is_required": True,
                "reason": "Prevents adverse clinical drug reactions.",
                "expected_improvement": "Reduces critical patient safety issues by 99%.",
                "priority": "critical",
                "score_impact": 20.0
            }
        ]

    def get_workflow_recommendations(self, workflow_steps_count: int) -> List[Dict[str, Any]]:
        recs = []
        if workflow_steps_count < 1:
            recs.append({
                "problem": "Missing Medical Triage Approval",
                "reason": "Admissions must be signed off by a chief physician or admitting nurse.",
                "suggested_fix": "Add an Admitting Nurse review step.",
                "expected_improvement": "Enforces clinical triage queues safety.",
                "priority": "critical"
            })
        return recs


class GenericRecommendationProvider(BaseRecommendationProvider):
    def get_provider_name(self) -> str:
        return "General Intake"

    def get_recommended_fields(self) -> List[Dict[str, Any]]:
        return [
            {
                "label": "Full Name",
                "field_key": "full_name",
                "field_type": "text",
                "is_required": True,
                "reason": "Standard identity collection.",
                "expected_improvement": "Uniquely logs submission actor.",
                "priority": "high",
                "score_impact": 15.0
            },
            {
                "label": "Contact Email",
                "field_key": "contact_email",
                "field_type": "text",
                "is_required": True,
                "reason": "Needed for system notifications.",
                "expected_improvement": "Enables automatic routing updates.",
                "priority": "high",
                "score_impact": 15.0
            }
        ]

    def get_workflow_recommendations(self, workflow_steps_count: int) -> List[Dict[str, Any]]:
        recs = []
        if workflow_steps_count < 1:
            recs.append({
                "problem": "Missing Review Action",
                "reason": "Submissions must have a general review step.",
                "suggested_fix": "Add a basic Operator review step.",
                "expected_improvement": "Logs audit accountability.",
                "priority": "medium"
            })
        return recs


def get_recommendation_provider(title: str, description: str) -> BaseRecommendationProvider:
    ctx = (title + " " + (description or "")).lower()
    
    if "leave" in ctx or "vacation" in ctx or "holiday" in ctx:
        return LeaveRecommendationProvider()
    elif "vendor" in ctx or "supplier" in ctx:
        return VendorRecommendationProvider()
    elif "expense" in ctx or "claim" in ctx or "reimbursement" in ctx:
        return ExpenseRecommendationProvider()
    elif "job" in ctx or "recruitment" in ctx or "career" in ctx or "apply" in ctx or "applicant" in ctx:
        return RecruitmentRecommendationProvider()
    elif "hospital" in ctx or "patient" in ctx or "medical" in ctx or "admission" in ctx:
        return HospitalRecommendationProvider()
    
    return GenericRecommendationProvider()
