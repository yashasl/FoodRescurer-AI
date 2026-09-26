"""
Safety Agent — advisory food-handling risk assessment.
NEVER certifies food as safe. Returns advisory risk level only.
"""
from datetime import datetime
from typing import Optional
from llm_client import call_llm, llm_available

DISCLAIMER = "Advisory only. Receiver must inspect food before acceptance. This is not a food-safety certification."

RISKY_FOODS = ["seafood", "fish", "shellfish", "egg", "raw", "sushi", "oyster"]
HIGH_RISK_STORAGE = ["ROOM_TEMP"]

def analyze_safety(
    food_name: str,
    food_type: str,
    prepared_at: str,
    storage_type: str,
    current_time: Optional[str] = None,
    notes: Optional[str] = None,
) -> dict:
    now = datetime.fromisoformat(current_time) if current_time else datetime.utcnow()
    prep = datetime.fromisoformat(prepared_at.replace("Z", "+00:00").replace("+00:00", ""))
    if prep.tzinfo:
        prep = prep.replace(tzinfo=None)
    if now.tzinfo:
        now = now.replace(tzinfo=None)

    age_hours = (now - prep).total_seconds() / 3600
    flags = []

    # Rule checks
    score = 0  # higher = more risk

    if age_hours > 6:
        score += 3
        flags.append(f"Food is {age_hours:.1f} hours old — beyond recommended 6-hour window for hot food.")
    elif age_hours > 4:
        score += 1
        flags.append(f"Food is {age_hours:.1f} hours old.")

    if storage_type in HIGH_RISK_STORAGE and age_hours > 3:
        score += 2
        flags.append("Stored at room temperature for extended period.")

    if food_type == "NON_VEG":
        score += 1
        flags.append("Non-vegetarian food requires careful handling.")

    name_lower = food_name.lower()
    for risky in RISKY_FOODS:
        if risky in name_lower:
            score += 2
            flags.append(f"Contains high-risk ingredient: {risky}.")
            break

    if storage_type == "FROZEN":
        score = max(0, score - 2)

    # Determine level
    if score >= 5:
        level = "HIGHER"
        rule_reason = "Multiple risk factors detected. Extra caution required."
    elif score >= 2:
        level = "MODERATE"
        rule_reason = "Some risk factors present. Standard precautions recommended."
    else:
        level = "LOW"
        rule_reason = "No significant risk factors detected under current rules."

    reason = rule_reason
    if llm_available():
        prompt = (
            f"Food safety advisory assessment:\n"
            f"- Food: {food_name} ({food_type})\n"
            f"- Age: {age_hours:.1f} hours\n"
            f"- Storage: {storage_type}\n"
            f"- Risk flags: {', '.join(flags) if flags else 'none'}\n"
            f"- Risk level: {level}\n\n"
            f"Write a brief 2-sentence advisory explanation. "
            f"ALWAYS remind the receiver to inspect food. Never certify it as safe."
        )
        llm_text = call_llm(prompt, system="You are a food safety advisor for a food rescue platform. Be cautious and advisory only.")
        if llm_text:
            reason = llm_text.strip()

    return {
        "level": level,
        "flags": flags,
        "ageHours": round(age_hours, 1),
        "storageType": storage_type,
        "reason": reason,
        "disclaimer": DISCLAIMER,
        "aiUsed": llm_available(),
    }
