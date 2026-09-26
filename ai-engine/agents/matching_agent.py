"""
Matching Agent — deterministic scoring + LLM explanation.
LLM NEVER invents users or database records.
"""
import math
from typing import List, Optional
from llm_client import call_llm, llm_available


WEIGHTS = {
    "foodCompatibility": 30,
    "quantityScore": 20,
    "distanceScore": 20,
    "timeScore": 15,
    "urgencyScore": 10,
    "reliabilityScore": 5,
}


def haversine_km(lat1, lng1, lat2, lng2) -> float:
    R = 6371
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def score_food_compatibility(food_type: str, requested_type: str) -> float:
    if requested_type == "ANY":
        return 100
    if food_type == requested_type:
        return 100
    compat = {"VEG": ["VEGAN"], "VEGAN": ["VEG"], "MIXED": ["VEG", "NON_VEG", "VEGAN"]}
    if requested_type in compat.get(food_type, []):
        return 60
    return 0


def score_quantity(available: float, requested: float) -> float:
    if available >= requested:
        return 100
    ratio = available / requested
    return ratio * 100


def score_distance(dist_km: float) -> float:
    if dist_km <= 2:
        return 100
    if dist_km <= 5:
        return 85
    if dist_km <= 10:
        return 65
    if dist_km <= 20:
        return 40
    return max(0, 100 - dist_km * 3)


def score_time(available_until_iso: str, required_before_iso: str) -> float:
    from datetime import datetime
    try:
        au = datetime.fromisoformat(available_until_iso.replace("Z", ""))
        rb = datetime.fromisoformat(required_before_iso.replace("Z", ""))
        overlap_min = (min(au, rb) - datetime.utcnow()).total_seconds() / 60
        if overlap_min > 240:
            return 100
        if overlap_min > 120:
            return 80
        if overlap_min > 60:
            return 60
        if overlap_min > 0:
            return 40
        return 0
    except Exception:
        return 50


def score_urgency(urgency: str) -> float:
    return {"CRITICAL": 100, "URGENT": 70, "NORMAL": 40}.get(urgency, 40)


def score_reliability(r: float) -> float:
    return min(100, r * 10)


def calculate_match_score(food: dict, request: dict, receiver_reliability: float = 5.0) -> dict:
    dist = haversine_km(
        food.get("latitude", 12.97), food.get("longitude", 77.59),
        request.get("latitude", 12.97), request.get("longitude", 77.59),
    )
    factors = {
        "foodCompatibility": score_food_compatibility(food.get("foodType", ""), request.get("foodType", "ANY")),
        "quantityScore": score_quantity(food.get("quantity", 0), request.get("quantity", 1)),
        "distanceScore": score_distance(dist),
        "timeScore": score_time(food.get("availableUntil", ""), request.get("requiredBefore", "")),
        "urgencyScore": score_urgency(food.get("urgency", "NORMAL")),
        "reliabilityScore": score_reliability(receiver_reliability),
    }
    total = sum((factors[k] * WEIGHTS[k]) / 100 for k in WEIGHTS)
    return {"score": round(total, 1), "factors": factors, "distanceKm": round(dist, 2)}


def run_matching(request: dict, receiver: dict, available_food: List[dict]) -> dict:
    candidates = []
    for food in available_food:
        result = calculate_match_score(food, request, receiver.get("reliabilityScore", 5))
        candidates.append({
            "foodId": str(food.get("id", "")),
            "foodName": food.get("foodName", ""),
            "foodType": food.get("foodType", ""),
            "quantity": food.get("quantity", 0),
            "urgency": food.get("urgency", "NORMAL"),
            "distanceKm": result["distanceKm"],
            "score": result["score"],
            "factors": result["factors"],
            "reason": "",
            "warnings": [],
        })

    candidates.sort(key=lambda x: x["score"], reverse=True)
    top = candidates[:5]

    recommended = top[0] if top else None
    warnings = []

    if recommended:
        if recommended["score"] < 50:
            warnings.append("Best available match has a low compatibility score.")
        if recommended["distanceKm"] > 15:
            warnings.append("Nearest available food is more than 15 km away.")

    reason = f"Top match scored {recommended['score'] if recommended else 0}/100 based on food type, quantity, distance, and urgency."

    if llm_available() and top:
        top_summary = "\n".join([
            f"- {c['foodName']} ({c['foodType']}), qty={c['quantity']}, dist={c['distanceKm']}km, score={c['score']}"
            for c in top[:3]
        ])
        prompt = (
            f"Food matching analysis for receiver request:\n"
            f"Request: {request.get('foodType','ANY')} food, quantity={request.get('quantity','?')}\n\n"
            f"Top matching food listings (from database only):\n{top_summary}\n\n"
            f"Explain in 2-3 sentences why the top match is recommended and any concerns. "
            f"Only reference the provided data. Do NOT invent any names or records."
        )
        llm_text = call_llm(prompt, system="You are a food rescue matching coordinator. Be concise. Only reference provided data.")
        if llm_text:
            reason = llm_text.strip()

    return {
        "matches": top,
        "recommendedMatch": recommended,
        "reason": reason,
        "warnings": warnings,
        "aiUsed": llm_available(),
    }
