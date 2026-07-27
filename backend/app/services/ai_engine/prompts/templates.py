class PromptTemplate:
    """
    Represents a prompt template supporting variable formatting.
    """
    def __init__(self, template: str):
        self.template = template

    def format(self, **kwargs) -> str:
        """
        Formats the template using provided kwargs.
        """
        return self.template.format(**kwargs)


# Reusable Prompts
ANALYSIS_PROMPT_TEMPLATE = PromptTemplate(
    "Analyze the form titled '{form_title}' containing the following fields:\n"
    "{fields_json}\n\n"
    "Generate structured recommendations based on compliance, validation checks, and UX optimizations."
)

FIX_PROMPT_TEMPLATE = PromptTemplate(
    "For the form '{form_title}', generate an actionable fix for this problem:\n"
    "Problem: {problem}\n"
    "Reason: {reason}\n"
    "Fix Type: {fix_type}\n\n"
    "Generate the exact implementable action details payload."
)

WORKFLOW_PROMPT_TEMPLATE = PromptTemplate(
    "Based on the business purpose of the form '{form_title}' and description '{description}', "
    "recommend an optimal sequence of workflow steps."
)
