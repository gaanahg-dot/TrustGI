from flask import Blueprint, request
from backend.services.learning_service import ActiveLearningService
from backend.database.collections import annotations_col
from backend.utils.helpers import api_response

annotation_bp = Blueprint("annotation_bp", __name__)

@annotation_bp.route("", methods=["POST"])
def create_annotation():
    data = request.get_json() or {}
    case_id = data.get("case_id")
    verified_label = data.get("verified_label")
    reviewer = data.get("reviewer_email", "expert@trustgi.org")
    notes = data.get("notes", "")
    action = data.get("action", "approved")

    if not case_id or not verified_label:
        return api_response(success=False, error="case_id and verified_label are required", status_code=400)

    try:
        doc = ActiveLearningService.submit_expert_annotation(
            case_id=case_id,
            verified_label=verified_label,
            reviewer_email=reviewer,
            notes=notes,
            action=action
        )
        return api_response(success=True, message="Expert annotation recorded", data=doc, status_code=201)
    except Exception as e:
        return api_response(success=False, error=str(e), status_code=500)

@annotation_bp.route("", methods=["GET"])
def list_annotations():
    items = list(annotations_col().find().sort("created_at", -1).limit(50))
    return api_response(success=True, data=items)
