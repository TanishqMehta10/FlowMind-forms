import os

class AIEngineConfig:
    """
    Centralized configuration for the Form Intelligence AI Engine.
    Loads configurations from environment variables with sensible production defaults.
    """
    def __init__(self):
        self.provider = os.getenv("AI_PROVIDER", "mock").strip().lower()
        self.gemini_api_key = os.getenv("GEMINI_API_KEY", "").strip()
        self.openai_api_key = os.getenv("OPENAI_API_KEY", "").strip()
        
        # Hyperparameters
        try:
            self.temperature = float(os.getenv("AI_TEMPERATURE", "0.2"))
        except ValueError:
            self.temperature = 0.2

        try:
            self.max_tokens = int(os.getenv("AI_MAX_TOKENS", "2048"))
        except ValueError:
            self.max_tokens = 2048

        try:
            self.timeout = float(os.getenv("AI_TIMEOUT", "30.0"))
        except ValueError:
            self.timeout = 30.0

        try:
            self.retry_count = int(os.getenv("AI_RETRY_COUNT", "3"))
        except ValueError:
            self.retry_count = 3
            
        # Model Name overrides
        self.gemini_model = os.getenv("GEMINI_MODEL_NAME", "gemini-1.5-pro").strip()
        self.openai_model = os.getenv("OPENAI_MODEL_NAME", "gpt-4o").strip()

    def validate(self) -> bool:
        """
        Validates that API keys are set for the selected LLM provider.
        """
        if self.provider == "gemini" and not self.gemini_api_key:
            return False
        if self.provider == "openai" and not self.openai_api_key:
            return False
        return True

settings = AIEngineConfig()
