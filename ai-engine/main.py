from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List, Any
import uvicorn

from config import PORT
from llm_client import check_ollama, llm_available
from agents.urgency_agent import analyze_urgency
from agents.safety_agent import analyze_safety
from agents.matching_agent import run_matching
from agents.cooking_plan_agent import estimate_cooking_count
from agents.impact_agent import get_impact_stats
from agents.demand_agent import get_demand_patterns
from agents.chat_agent import chat

app = FastAPI(title="FoodRescue AI Engine", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Check Ollama on startup
@app.on_event("startup")
async def startup():
    available = check_ollama()
    print(f"🤖 Ollama/LLM available: {available}")
    if not available:
        print("⚠️  Running in rule-based fallback mode (no LLM)")


# ─── Schemas ────────────────────────────────────────────────────────────────

class FoodAnalysisRequest(BaseModel):
    foodName: str
    foodType: str
    quantity: float
    preparedAt: str
    availableUntil: str
    storageType: str = "ROOM_TEMP"
    currentTime: Optional[str] = None
    notes: Optional[str] = None

class MatchRequest(BaseModel):
    request: dict
    receiver: dict
    availableFood: List[dict]

class CookingPlanRequest(BaseModel):
    userId: str = ""
    userAvgCustomers: int = 0
    area: str = ""
    mealType: str = "mixed"
    eventType: Optional[str] = None
    expectedGuests: Optional[int] = None

class ChatRequest(BaseModel):
    message: str
    role: str = "DONOR"
    userId: str = ""


# ─── Routes ─────────────────────────────────────────────────────────────────

@app.get("/")
def root():
    return {"service": "FoodRescue AI Engine", "status": "running", "llm": llm_available()}

@app.get("/health")
def health():
    return {"status": "ok", "llm_available": llm_available()}


@app.post("/ai/analyze-food")
def analyze_food(req: FoodAnalysisRequest):
    """Analyze a food listing: urgency + safety assessment."""
    try:
        urgency = analyze_urgency(
            prepared_at=req.preparedAt,
            available_until=req.availableUntil,
            current_time=req.currentTime,
        )
        safety = analyze_safety(
            food_name=req.foodName,
            food_type=req.foodType,
            prepared_at=req.preparedAt,
            storage_type=req.storageType,
            current_time=req.currentTime,
            notes=req.notes,
        )
        return {
            "urgency": urgency,
            "safety": safety,
            "recommendation": _build_recommendation(urgency, safety),
            "aiUsed": llm_available(),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/ai/match")
def match_food(req: MatchRequest):
    """Match available food to a receiver request."""
    try:
        return run_matching(req.request, req.receiver, req.availableFood)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/ai/cooking-plan")
def cooking_plan(req: CookingPlanRequest):
    """Pre-cooking estimation — how much to cook based on data."""
    try:
        return estimate_cooking_count(
            user_id=req.userId,
            avg_customers=req.userAvgCustomers,
            area=req.area,
            meal_type=req.mealType,
            event_type=req.eventType,
            expected_guests=req.expectedGuests,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/ai/chat")
def ai_chat(req: ChatRequest):
    """Role-aware AI assistant."""
    try:
        return chat(req.message, req.role, req.userId)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/ai/impact")
def impact():
    """Platform impact statistics from MongoDB."""
    try:
        return get_impact_stats()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/ai/demand-insights")
def demand_insights():
    """Historical demand and surplus patterns."""
    try:
        return get_demand_patterns()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/ai/refresh-llm")
def refresh_llm():
    """Manually re-check if Ollama is available."""
    available = check_ollama()
    return {"llm_available": available}


# ─── Helpers ────────────────────────────────────────────────────────────────

def _build_recommendation(urgency: dict, safety: dict) -> dict:
    u = urgency.get("level", "NORMAL")
    s = safety.get("level", "LOW")

    if u == "CRITICAL":
        action = "Post immediately and contact receivers/delivery partners now."
    elif u == "URGENT":
        action = "Post and initiate matching within the next 30 minutes."
    else:
        action = "Post listing — standard matching flow will handle this."

    if s == "HIGHER":
        action += " Ensure receiver inspects food carefully before distribution."
    elif s == "MODERATE":
        action += " Advise receiver to verify food condition on arrival."

    return {
        "urgency": u,
        "safety": s,
        "action": action,
        "priority": 3 if u == "CRITICAL" else 2 if u == "URGENT" else 1,
    }


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=PORT, reload=True)
