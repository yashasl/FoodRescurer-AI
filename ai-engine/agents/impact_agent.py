"""
Impact Agent — calculates real impact stats from MongoDB.
All numbers come from the database, never fabricated.
"""
from pymongo import MongoClient
from config import MONGO_URI
from llm_client import call_llm, llm_available


def get_impact_stats() -> dict:
    try:
        client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=3000)
        db = client["foodrescue"]

        total_tx = db.transactions.count_documents({"status": "COMPLETED"})
        total_food_result = list(db.transactions.aggregate([
            {"$match": {"status": "COMPLETED"}},
            {"$group": {"_id": None, "total": {"$sum": "$quantity"}, "sales": {"$sum": {"$cond": [{"$eq": ["$transactionType", "SALE"]}, 1, 0]}}, "donations": {"$sum": {"$cond": [{"$eq": ["$transactionType", "DONATION"]}, 1, 0]}}}}
        ]))
        total_qty = total_food_result[0]["total"] if total_food_result else 0
        total_sales = total_food_result[0]["sales"] if total_food_result else 0
        total_donations = total_food_result[0]["donations"] if total_food_result else 0

        active_listings = db.foodlistings.count_documents({"status": "AVAILABLE"})
        urgent_listings = db.foodlistings.count_documents({"urgency": {"$in": ["URGENT", "CRITICAL"]}, "status": "AVAILABLE"})
        deliveries = db.deliveries.count_documents({"status": "DELIVERED"})

        by_food_type = list(db.transactions.aggregate([
            {"$match": {"status": "COMPLETED"}},
            {"$group": {"_id": "$foodType", "count": {"$sum": 1}, "qty": {"$sum": "$quantity"}}}
        ]))

        # Estimated kg saved (average serving ~300g)
        kg_saved = round(total_qty * 0.3, 1)
        co2_saved = round(kg_saved * 2.5, 1)  # rough estimate 2.5kg CO2 per kg food waste

        client.close()

        summary = {
            "completedTransactions": total_tx,
            "foodRescued": total_qty,
            "donations": total_donations,
            "sales": total_sales,
            "peopleServed": total_qty,
            "deliveries": deliveries,
            "activeListings": active_listings,
            "urgentListings": urgent_listings,
            "estimatedKgSaved": kg_saved,
            "estimatedCO2Saved": co2_saved,
            "byFoodType": by_food_type,
        }

        insight = f"{total_qty} servings rescued across {total_tx} transactions. Estimated {kg_saved}kg food waste avoided."
        if llm_available() and total_tx > 0:
            prompt = (
                f"Food rescue platform impact summary:\n"
                f"- {total_qty} servings rescued\n"
                f"- {total_tx} completed transactions\n"
                f"- {total_donations} donations, {total_sales} marketplace sales\n"
                f"- {deliveries} deliveries completed\n"
                f"- ~{kg_saved}kg food waste avoided\n"
                f"- ~{co2_saved}kg CO2 equivalent saved\n\n"
                f"Write 2 sentences celebrating this impact for the admin dashboard. Be genuine, not hyperbolic."
            )
            llm_text = call_llm(prompt, system="You are an impact analyst for a food rescue platform.")
            if llm_text:
                insight = llm_text.strip()

        summary["insight"] = insight
        summary["aiUsed"] = llm_available()
        return summary

    except Exception as e:
        return {
            "error": str(e),
            "completedTransactions": 0,
            "foodRescued": 0,
            "peopleServed": 0,
            "insight": "Impact data unavailable.",
            "aiUsed": False,
        }
