class SemanticPromptBuilder:
    """
    Orchestrates prompting instructions for the Semantic Intelligence engine.
    Ensures LLM focusing is locked on semantic reasoning tasks (PII, risks,
    automations, and workflow guidelines) rather than deterministic rules.
    """
    def __init__(self):
        self.system_instruction = (
            "You are FlowMind's Form Intelligence Expert.\n"
            "Analyze the business structure of the form described in the context "
            "and generate a structured semantic analysis report.\n\n"
            "Do NOT check static validation rules (empty labels, keys, duplicates), as those "
            "are handled by the static Rule Engine.\n"
            "Focus exclusively on semantic reasoning:\n"
            "1. Business Purpose: Infer the category (e.g. Leave Request) and objective of the form.\n"
            "2. Business Completeness: Recommend missing fields logically needed to complete the process.\n"
            "3. Workflow Intelligence: Suggest approval roles and steps to audit the request.\n"
            "4. Compliance: Detect PII, GDPR, HIPAA, and missing privacy consent checkbox fields.\n"
            "5. Automation: Suggest email, webhooks, or CRM/ERP integrations to automate tasks.\n"
            "6. Risk Analysis: Highlight operational, security, compliance, or financial exposures.\n\n"
            "Provide your response strictly as a JSON object matching the requested schema. Do not output preamble."
        )

    def build_prompt(self, form_context: str) -> str:
        """
        Assembles the final user prompt merging the form context with evaluation commands.
        """
        prompt = (
            f"Analyze the following business form structure context:\n\n"
            f"{form_context}\n\n"
            f"Execute Business, Compliance, Workflow, Automation, and Risk analyses.\n"
            f"Provide a JSON object conforming to the SemanticIntelligenceReport schema structure."
        )
        return prompt
