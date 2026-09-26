"""
Demand & Surplus Intelligence Agent.
Uses MongoDB historical data — NO ML.
Pattern analysis only.
"""
from pymongo import MongoClient
from config import MONGO_URI
from llm_client import call_llm, llm_available


def get_demand_patterns() -> dict:
    try:
        client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=3000)
        db = client["foodrescue"]

        # Demand: group requests by day, time, area, food type
        demand_by_day = list(db.foodrequests.aggregate([
            {"$group": {"_id": {"day": "$dayOfWeek", "slot": "$timeSlot"}, "count": {"$sum": 1}, "avgQty": {"$avg": "$quantity"}}},
            {"$sort": {"count": -1}},
            {"$limit": 10}
        ]))

        demand_by_area = list(db.transactions.aggregate([
            {"$match": {"status": "COMPLETED"}},
            {"$group": {"_id": "$area", "count": {"$sum": 1}, "avgQty": {"$avg": "$quantity"}}},
            {"$sort": {"count": -1}},
            {"$limit": 5}
        ]))

        surplus_by_day = list(db.transactions.aggregate([
            {"$match": {"status": "COMPLETED", "transactionType": "DONATION"}},
            {"$group": {"_id": {"day": "$dayOfWeek", "slot": "$timeSlot"}, "count": {"$sum": 1}, "avgQty": {"$avg": "$quantity"}}},
            {"$sort": {"count": -1}},
            {"$limit": 10}
        ]))

        surplus_by_food = list(db.transactions.aggregate([
            {"$match": {"status": "COMPLETED"}},
            {"$group": {"_id": "$foodType", "count": {"$sum": 1}, "avgQty": {"$avg": "$quantity"}}},
            {"$sort": {"count": -1}}
        ]))

        client.close()

        patterns = {
            "demandByDay": demand_by_day,
            "demandByArea": demand_by_area,
            "surplusByDay": surplus_by_day,
            "surplusByFood": surplus_by_food,
            "dataType": "HISTORICAL_PATTERN",
            "disclaimer": "Based on historical transaction data. Not a machine-learning prediction.",
        }

        insight = "Historical patterns analyzed from transaction data."
        if llm_available():
            top_demand = demand_by_area[0]["_id"] if demand_by_area else "unknown"
            top_surplus_day = surplus_by_day[0]["_id"] if surplus_by_day else {}
            prompt = (
                f"Historical food rescue platform patterns (not ML predictions):\n"
                f"- Highest demand area: {top_demand}\n"
                f"- Peak surplus day/slot: {top_surplus_day}\n"
                f"- Top surplus food types: {[s['_id'] for s in surplus_by_food[:3]]}\n\n"
                f"Write 2-3 actionable insights for the admin dashboard. "
                f"Label them clearly as 'HISTORICAL PATTERN'. Be specific and practical."
            )
            llm_text = call_llm(prompt, system="You are a data analyst for a food rescue platform.")
            if llm_text:
                insight = llm_text.strip()

        patterns["insight"] = insight
        patterns["aiUsed"] = llm_available()
        return patterns

    except Exception as e:
        return {"error": str(e), "patterns": [], "aiUsed": False}
