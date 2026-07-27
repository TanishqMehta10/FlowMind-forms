from abc import ABC, abstractmethod

class BaseLLMProvider(ABC):
    """
    Abstract Base LLM Provider.
    Enforces unified interfaces for integrating third-party AI APIs (Gemini, OpenAI, Mock, etc.).
    """
    @abstractmethod
    def call_provider(self, prompt: str, system_instruction: str | None = None) -> str:
        """
        Invokes the provider with the prompt and system instruction.
        Returns the raw string output from the LLM.
        """
        pass
