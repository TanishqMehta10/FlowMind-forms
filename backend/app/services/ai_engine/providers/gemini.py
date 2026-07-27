import httpx
from app.services.ai_engine.providers.base import BaseLLMProvider
from app.services.ai_engine.config import settings
from app.services.ai_engine.exceptions import AIProviderError

class GeminiLLMProvider(BaseLLMProvider):
    """
    Production-ready Google Gemini API provider.
    Fires direct REST content generation requests and enforces JSON output mime-types.
    """
    def __init__(self, api_key: str, model_name: str | None = None):
        self.api_key = api_key
        self.model_name = model_name or settings.gemini_model

    def call_provider(self, prompt: str, system_instruction: str | None = None) -> str:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model_name}:generateContent?key={self.api_key}"
        
        contents = [
            {
                "parts": [
                    {"text": prompt}
                ]
            }
        ]
        
        payload = {
            "contents": contents,
            "generationConfig": {
                "temperature": settings.temperature,
                "maxOutputTokens": settings.max_tokens,
                "responseMimeType": "application/json"
            }
        }
        
        if system_instruction:
            payload["systemInstruction"] = {
                "parts": [
                    {"text": system_instruction}
                ]
            }
            
        headers = {"Content-Type": "application/json"}
        
        try:
            with httpx.Client() as client:
                res = client.post(
                    url,
                    json=payload,
                    headers=headers,
                    timeout=settings.timeout
                )
                
                if res.status_code != 200:
                    raise AIProviderError(f"Gemini API returned status {res.status_code}: {res.text}")
                    
                response_json = res.json()
                
                # Verify candidates structure
                candidates = response_json.get("candidates", [])
                if not candidates:
                    raise AIProviderError("Gemini API response did not contain candidates.")
                    
                parts = candidates[0].get("content", {}).get("parts", [])
                if not parts:
                    raise AIProviderError("Gemini API candidate content did not contain parts.")
                    
                return parts[0].get("text", "")
                
        except httpx.RequestError as re:
            raise AIProviderError(f"HTTP request to Gemini API failed: {re}")
        except Exception as e:
            if not isinstance(e, AIProviderError):
                raise AIProviderError(f"Unhandled Gemini provider error: {str(e)}")
            raise
