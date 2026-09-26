"""
LLM client with graceful fallback when Ollama is unavailable.
"""
import httpx
import json
from config import OLLAMA_URL, LLM_MODEL

OLLAMA_AVAILABLE = False


def check_ollama() -> bool:
    global OLLAMA_AVAILABLE
    try:
        r = httpx.get(f"{OLLAMA_URL}/api/tags", timeout=3)
        OLLAMA_AVAILABLE = r.status_code == 200
    except Exception:
        OLLAMA_AVAILABLE = False
    return OLLAMA_AVAILABLE


def call_llm(prompt: str, system: str = "") -> str:
    """Call Ollama Llama model. Returns text response or fallback message."""
    global OLLAMA_AVAILABLE
    try:
        payload = {
            "model": LLM_MODEL,
            "prompt": f"{system}\n\n{prompt}" if system else prompt,
            "stream": False,
        }
        r = httpx.post(f"{OLLAMA_URL}/api/generate", json=payload, timeout=30)
        if r.status_code == 200:
            OLLAMA_AVAILABLE = True
            return r.json().get("response", "")
        OLLAMA_AVAILABLE = False
        return ""
    except Exception as e:
        OLLAMA_AVAILABLE = False
        return ""


def llm_available() -> bool:
    return OLLAMA_AVAILABLE
