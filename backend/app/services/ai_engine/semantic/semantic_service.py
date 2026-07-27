from app.services.ai_engine.services.ai_service import AIEngineService
from app.services.ai_engine.schemas.base import SemanticIntelligenceReport
from app.services.ai_engine.semantic.context_builder import SemanticContextBuilder
from app.services.ai_engine.semantic.prompt_builder import SemanticPromptBuilder

class SemanticIntelligenceService:
    """
    Production-grade orchestrator service for the Semantic Intelligence layer.
    Coordinates context extraction, prompt formatting, LLM requests via the AI foundation,
    and returns a structured SemanticIntelligenceReport Pydantic model.
    """
    def __init__(self, ai_service: AIEngineService):
        self.ai_service = ai_service
        self.context_builder = SemanticContextBuilder()
        self.prompt_builder = SemanticPromptBuilder()

    def analyze_form_semantics(
        self,
        form_snapshot: dict,
        max_retries: int | None = None
    ) -> SemanticIntelligenceReport:
        """
        Analyzes the form snapshot semantics.
        1. Compiles context summarizing fields and rule infractions.
        2. Formats prompt and system instructions.
        3. Invokes the AI foundation provider.
        4. Validates and returns the SemanticIntelligenceReport.
        """
        # 1. Compile form context
        context = self.context_builder.build_context(form_snapshot)
        
        # 2. Build final prompt
        prompt = self.prompt_builder.build_prompt(context)
        
        # 3. Request LLM execution task (structured parsing is handled inside run_intelligence_task)
        report: SemanticIntelligenceReport = self.ai_service.run_intelligence_task(
            prompt=prompt,
            schema=SemanticIntelligenceReport,
            system_instruction=self.prompt_builder.system_instruction,
            max_retries=max_retries
        )
        
        return report
