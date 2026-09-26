"""
Urgency Agent — deterministic time-based calculation + optional LLM explanation.
"""
from datetime import datetime
from typing import Optional
from llm_client import call_llm, llm_available


def analyze_urgency(
    prepared_at: str,
    available_until: str,
    current_time: Optional[str] = None,
) -> dict:
    now = datetime.fromisoformat(current_time) if current_time else datetime.utcnow()
    prep = datetime.fromisoformat(prepared_at.replace("Z", "+00:00").replace("+00:00", ""))
    deadline = datetime.fromisoformat(available_until.replace("Z", "+00:00").replace("+00:00", ""))

    # Replace timezone-aware with naive for simplicity
    if prep.tzinfo:
        prep = prep.replace(tzinfo=None)
    if deadline.tzinfo:
        deadline = deadline.replace(tzinfo=None)
    if now.tzinfo:
        now = now.replace(tzinfo=None)

    time_remaining_min = (deadline - now).total_seconds() / 60
    age_hours = (now - prep).total_seconds() / 3600

    # Deterministic rules
    if time_remaining_min <= 90 or age_hours >= 6:
        level = "CRITICAL"
        rule_reason = f"Only {int(time_remaining_min)} minutes remaining before expiry. Food is {age_hours:.1f} hours old."
        action = "Immediate pickup required — contact receiver/delivery partner now."
    elif time_remaining_min <= 240 or age_hours >= 4:
        level = "URGENT"
        rule_reason = f"{int(time_remaining_min)} minutes remaining. Food is {age_hours:.1f} hours old."
        action = "Coordinate pickup within the next hour."
    else:
        level = "NORMAL"
        rule_reason = f"{int(time_remaining_min)} minutes remaining. Food is {age_hours:.1f} hours old."
        action = "Standard matching and pickup flow."

    reason = rule_reason
    if llm_available():
        prompt = (
            f"Food urgency assessment:\n"
            f"- Time remaining: {int(time_remaining_min)} minutes\n"
            f"- Age of food: {age_hours:.1f} hours\n"
            f"- Urgency level determined: {level}\n"
            f"Write a brief 1-2 sentence natural language explanation for the donor/coordinator. "
            f"Do not suggest anything beyond the platform scope."
        )
        llm_text = call_llm(prompt, system="You are a food rescue coordinator assistant. Be concise and practical.")
        if llm_text:
            reason = llm_text.strip()

    return {
        "level": level,
        "timeRemainingMinutes": max(0, int(time_remaining_min)),
        "ageHours": round(age_hours, 1),
        "reason": reason,
        "recommendedAction": action,
        "aiUsed": llm_available(),
    }
