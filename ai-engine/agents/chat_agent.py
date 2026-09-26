"""
Chat Agent — role-aware AI assistant.
Routes user questions to appropriate context.
Falls back gracefully if LLM unavailable.
"""
from llm_client import call_llm, llm_available

ROLE_CONTEXT = {
    "DONOR": (
        "You are an AI assistant for food donors on a food rescue platform. "
        "Help with: listing surplus food, understanding urgency levels, safety guidelines, "
        "donation impact, and using the platform features. "
        "Keep responses practical and under 4 sentences."
    ),
    "RECEIVER": (
        "You are an AI assistant for food receivers (NGOs, food banks) on a food rescue platform. "
        "Help with: finding available food, understanding match scores, coordinating pickups, "
        "and platform guidelines. Keep responses practical and under 4 sentences."
    ),
    "CUSTOMER": (
        "You are an AI assistant for customers on a surplus food marketplace. "
        "Help with: finding discounted food nearby, understanding pricing, ordering process, "
        "and food safety basics. Keep responses practical and under 4 sentences."
    ),
    "DELIVERY_PARTNER": (
        "You are an AI assistant for delivery partners on a food rescue platform. "
        "Help with: accepting jobs, pickup/drop logistics, urgency handling, "
        "and completing deliveries. Keep responses practical and under 4 sentences."
    ),
    "ADMIN": (
        "You are an AI assistant for platform admins on a food rescue platform. "
        "Help with: understanding analytics, demand-supply gaps, platform optimization, "
        "and operational decisions. Keep responses analytical and under 5 sentences."
    ),
}

FALLBACK_RESPONSES = {
    "DONOR": "I can help you list surplus food, check urgency levels, and understand food safety guidelines. The AI assistant is warming up — please try again in a moment.",
    "RECEIVER": "I can help you find available food and understand match scores. The AI assistant is warming up — please try again in a moment.",
    "CUSTOMER": "I can help you find affordable surplus food nearby. The AI assistant is warming up — please try again in a moment.",
    "DELIVERY_PARTNER": "I can help you manage your delivery jobs. The AI assistant is warming up — please try again in a moment.",
    "ADMIN": "I can help you understand platform analytics and operational insights. The AI assistant is warming up — please try again in a moment.",
}


def chat(message: str, role: str, user_id: str = "") -> dict:
    role = role.upper()
    system = ROLE_CONTEXT.get(role, ROLE_CONTEXT["DONOR"])

    if not llm_available():
        return {
            "answer": FALLBACK_RESPONSES.get(role, "AI assistant is currently unavailable."),
            "fallback": True,
            "aiUsed": False,
        }

    response = call_llm(message, system=system)
    if not response:
        return {
            "answer": FALLBACK_RESPONSES.get(role, "AI assistant is currently unavailable."),
            "fallback": True,
            "aiUsed": False,
        }

    return {
        "answer": response.strip(),
        "fallback": False,
        "aiUsed": True,
    }
