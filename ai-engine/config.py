import os
from dotenv import load_dotenv

load_dotenv()

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
LLM_MODEL = os.getenv("LLM_MODEL", "llama3.2")
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/foodrescue")
PORT = int(os.getenv("PORT", 8000))
