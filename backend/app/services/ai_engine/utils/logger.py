import logging

# Configure AI engine logging channel
logger = logging.getLogger("AI_ENGINE")
logger.setLevel(logging.INFO)

# Ensure handler is registered
if not logger.handlers:
    ch = logging.StreamHandler()
    formatter = logging.Formatter("[AI-ENGINE] %(asctime)s - %(levelname)s - %(message)s")
    ch.setFormatter(formatter)
    logger.addHandler(ch)

def log_ai_call(provider: str, latency: float, token_usage: dict | None = None, errors: str | None = None):
    """
    Logs telemetry data for an LLM provider call.
    """
    tokens = f"Token Usage: {token_usage}" if token_usage else "Token Usage: N/A"
    err = f" | Error: {errors}" if errors else ""
    logger.info(
        f"Provider: {provider} | Latency: {latency:.3f}s | {tokens}{err}"
    )

def log_ai_retry(attempt: int, max_retries: int, error: str):
    """
    Logs details for a failed attempt that triggers a retry.
    """
    logger.warning(
        f"Attempt {attempt}/{max_retries} failed: {error}. Retrying..."
    )
