from flask import Blueprint, request
from backend.services.learning_service import ActiveLearningService
from backend.utils.helpers import api_response

learning_bp = Blueprint("learning_bp", __name__)

@learning_bp.route("/queue", methods=["GET"])
def get_queue():
    sort_by = request.args.get("sort_by", "priority_score")
    queue_items = ActiveLearningService.get_queue(sort_by=sort_by)
    return api_response(success=True, data=queue_items)

@learning_bp.route("/select", methods=["POST"])
def select_samples():
    data = request.get_json() or {}
    strategy = data.get("strategy", "uncertainty")
    limit = int(data.get("limit", 10))

    sort_keys = {
        "uncertainty": "entropy",
        "diversity": "diversity_score",
        "disagreement": "model_disagreement",
        "priority": "priority_score"
    }
    key = sort_keys.get(strategy, "priority_score")
    items = ActiveLearningService.get_queue(sort_by=key)[:limit]
    return api_response(success=True, data=items)
