import datetime
from backend.database.collections import model_failures_col

class FailureService:
    @staticmethod
    def get_failure_analytics(category=None, error_type=None, model_name=None):
        query = {}
        if category and category != "all":
            query["actual_label"] = category
        if error_type and error_type != "all":
            query["error_category"] = error_type
        if model_name and model_name != "all":
            query["model_name"] = model_name

        total_failures = model_failures_col().count_documents({})
        filtered_failures_count = model_failures_col().count_documents(query)
        if total_failures == 0:
            return {
                "total_failures": 0,
                "filtered_count": 0,
                "category_breakdown": {},
                "error_type_breakdown": {},
                "model_breakdown": {},
                "recent_failures": []
            }

        pipeline_category = [
            {"$group": {"_id": "$actual_label", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}}
        ]
        cat_counts = {item["_id"]: item["count"] for item in model_failures_col().aggregate(pipeline_category) if item["_id"]}

        pipeline_error = [
            {"$group": {"_id": "$error_category", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}}
        ]
        err_counts = {item["_id"]: item["count"] for item in model_failures_col().aggregate(pipeline_error) if item["_id"]}

        pipeline_model = [
            {"$group": {"_id": "$model_name", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}}
        ]
        model_counts = {item["_id"]: item["count"] for item in model_failures_col().aggregate(pipeline_model) if item["_id"]}

        recent = list(model_failures_col().find(query).sort("created_at", -1).limit(50))

        return {
            "total_failures": total_failures,
            "filtered_count": filtered_failures_count,
            "category_breakdown": cat_counts,
            "error_type_breakdown": err_counts,
            "model_breakdown": model_counts,
            "recent_failures": recent
        }

    @staticmethod
    def get_failure_detail(failure_id):
        fail_doc = model_failures_col().find_one({"failure_id": failure_id})
        if not fail_doc:
            return None

        # Find similar failures with same error category or same actual label
        similar = list(model_failures_col().find({
            "actual_label": fail_doc["actual_label"],
            "failure_id": {"$ne": failure_id}
        }).limit(5))

        return {
            "failure": fail_doc,
            "similar_failures": similar
        }
