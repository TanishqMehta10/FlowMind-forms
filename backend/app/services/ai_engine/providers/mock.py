import json
from app.services.ai_engine.providers.base import BaseLLMProvider
from app.services.ai_engine.exceptions import AIProviderError

class MockLLMProvider(BaseLLMProvider):
    """
    Mock LLM Provider for offline executions, testing, and error simulations.
    Can be configured statefully to return malformed JSON or raise timeouts.
    """
    def __init__(self):
        self.call_count = 0
        self.fail_first_n = 0
        self.invalid_json_first_n = 0

    def configure_failure_simulation(self, fail_first_n: int = 0, invalid_json_first_n: int = 0):
        """
        Configures simulation parameters for tests.
        """
        self.fail_first_n = fail_first_n
        self.invalid_json_first_n = invalid_json_first_n
        self.call_count = 0

    def call_provider(self, prompt: str, system_instruction: str | None = None) -> str:
        self.call_count += 1
        
        # 1. Simulate provider API failure (e.g. timeout / connection issue)
        if self.call_count <= self.fail_first_n:
            raise AIProviderError(f"Simulated API failure (attempt {self.call_count})")
            
        # 2. Simulate malformed/invalid JSON response
        if self.call_count <= (self.fail_first_n + self.invalid_json_first_n):
            return "{ malformed_json: true, missing_close_bracket "

        # 3. Simulate correct semantic intelligence payload
        if "semanticintelligencereport" in prompt.lower() or "business, compliance" in prompt.lower():
            return json.dumps({
                "business_purpose": "Collect details from employees to request and track annual leave approvals.",
                "business_category": "Leave Request",
                "typical_business_process": "Employee submits leave request -> Line Manager reviews -> HR adjusts balance.",
                "missing_information": [
                    {
                        "field_name": "Emergency Contact",
                        "field_type": "text",
                        "reason": "Required to reach out in case of urgent matters during leave",
                        "is_required": False
                    }
                ],
                "workflow_recommendations": [
                    {
                        "step_name": "HR Review",
                        "step_type": "approval",
                        "assigned_role": "hr",
                        "reason": "Verify corporate leave policy compliance and remaining balances"
                    }
                ],
                "automation_recommendations": [
                    {
                        "automation_type": "Email Notification",
                        "target_system": "SMTP Server",
                        "reason": "Notify the employee of the manager's decision instantly"
                    }
                ],
                "compliance_findings": [
                    {
                        "standard": "GDPR",
                        "details": "Contains employee name and email without consent checkboxes",
                        "risk_level": "HIGH"
                    }
                ],
                "risk_findings": [
                    {
                        "category": "operational",
                        "description": "Short notice leaves might affect project delivery timelines",
                        "impact": "Project milestones delayed"
                    }
                ],
                "reasoning": "Standard leave form containing employee identification but missing contact information.",
                "confidence": 0.98
            })

        # 4. Simulate correct form analysis payload
        if "analyze" in prompt.lower() or "analysis" in prompt.lower():
            return json.dumps({
                "overall_score": 85.0,
                "scores": {
                    "ux": 90.0,
                    "security": 80.0,
                    "compliance": 95.0,
                    "completeness": 75.0
                },
                "recommendations": [
                    {
                        "id": "rec_ux_01",
                        "category": "ux",
                        "priority": "HIGH",
                        "problem": "Missing placeholders",
                        "reason": "Form fields without placeholders cause onboarding friction.",
                        "confidence_score": 0.95
                    }
                ]
            })

        # 4. Default return matching test validation schema
        return json.dumps({
            "status": "success",
            "result_count": 1,
            "message": "Mocked validation output successfully resolved"
        })
