"""
Cooking Plan Agent — pre-cooking AI support.
Helps donors estimate how much to cook based on:
- Historical transaction data from MongoDB
- User's stated avg customers
- Day of week, time, location
- General crowd estimation rules
"""
from datetime import datetime
from typing import Optional
from llm_client import call_llm, llm_available
from pymongo import MongoClient
from config import MONGO_URI


def get_historical_avg(donor_id: str, day_of_week: str, time_slot: str) -> Optional[float]:
    try:
        client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=3000)
        db = client["foodrescue"]
        pipeline = [
            {"$match": {"donorId": donor_id, "dayOfWeek": day_of_week, "timeSlot": time_slot, "status": "COMPLETED"}},
            {"$group": {"_id": None, "avgQty": {"$avg": "$quantity"}, "count": {"$sum": 1}}},
        ]
        result = list(db.transactions.aggregate(pipeline))
        client.close()
        if result and result[0]["count"] >= 3:
            return round(result[0]["avgQty"], 0)
        return None
    except Exception:
        return None


def get_area_demand(area: str, day_of_week: str) -> Optional[float]:
    try:
        client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=3000)
        db = client["foodrescue"]
        pipeline = [
            {"$match": {"area": area, "dayOfWeek": day_of_week, "status": "COMPLETED"}},
            {"$group": {"_id": None, "avgQty": {"$avg": "$quantity"}, "count": {"$sum": 1}}},
        ]
        result = list(db.transactions.aggregate(pipeline))
        client.close()
        if result and result[0]["count"] >= 2:
            return round(result[0]["avgQty"], 0)
        return None
    except Exception:
        return None


def estimate_cooking_count(
    user_id: str,
    avg_customers: int,
    area: str,
    meal_type: str,
    event_type: Optional[str] = None,
    expected_guests: Optional[int] = None,
) -> dict:
    now = datetime.utcnow()
    day = now.strftime("%A")
    hour = now.hour
    time_slot = "morning" if hour < 10 else "afternoon" if hour < 14 else "evening" if hour < 18 else "night"

    # Gather data points
    historical_avg = get_historical_avg(user_id, day, time_slot)
    area_avg = get_area_demand(area, day)

    # Factors
    day_multiplier = {"Friday": 1.3, "Saturday": 1.4, "Sunday": 1.2}.get(day, 1.0)
    slot_multiplier = {"evening": 1.2, "afternoon": 1.0, "morning": 0.9, "night": 0.8}.get(time_slot, 1.0)

    # Base estimate
    if expected_guests and expected_guests > 0:
        base = expected_guests
        source = "expected_guests"
    elif historical_avg:
        base = historical_avg
        source = "historical_average"
    elif avg_customers > 0:
        base = avg_customers
        source = "user_average"
    else:
        base = 50
        source = "general_estimate"

    adjusted = round(base * day_multiplier * slot_multiplier)
    buffer = round(adjusted * 0.10)  # 10% buffer
    recommended = adjusted + buffer

    factors = {
        "baseCount": base,
        "source": source,
        "dayMultiplier": day_multiplier,
        "slotMultiplier": slot_multiplier,
        "day": day,
        "timeSlot": time_slot,
        "historicalAvg": historical_avg,
        "areaAvg": area_avg,
        "buffer": buffer,
    }

    explanation = (
        f"Based on {source.replace('_', ' ')}: {base} people. "
        f"{day} {time_slot} demand factor applied ({day_multiplier}x day, {slot_multiplier}x time). "
        f"Recommended: {recommended} servings including 10% buffer."
    )

    if llm_available():
        data_summary = (
            f"Meal: {meal_type}, Event: {event_type or 'regular service'}\n"
            f"Day: {day}, Time slot: {time_slot}\n"
            f"Base estimate: {base} (source: {source})\n"
            f"Historical avg for this slot: {historical_avg or 'insufficient data'}\n"
            f"Area demand avg: {area_avg or 'insufficient data'}\n"
            f"Day multiplier: {day_multiplier}, Slot multiplier: {slot_multiplier}\n"
            f"Final recommendation: {recommended} servings"
        )
        prompt = (
            f"A food business owner wants to know how much to cook before their service.\n\n"
            f"Data:\n{data_summary}\n\n"
            f"Give a friendly, practical 3-4 sentence recommendation. "
            f"Mention the recommended count. Suggest what to do with surplus (list on the platform). "
            f"Note this is an estimate, not a guarantee."
        )
        llm_text = call_llm(prompt, system="You are a helpful AI assistant for a food rescue platform, advising restaurant owners on portion planning.")
        if llm_text:
            explanation = llm_text.strip()

    return {
        "recommendedServings": recommended,
        "baseEstimate": base,
        "adjustedEstimate": adjusted,
        "buffer": buffer,
        "factors": factors,
        "explanation": explanation,
        "dataSource": source,
        "aiUsed": llm_available(),
        "disclaimer": "This is an AI estimate based on available data. Actual demand may vary.",
    }
