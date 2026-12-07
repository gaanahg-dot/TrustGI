import datetime
from flask import Blueprint, request
from backend.database.collections import disagreements_col, cases_col, predictions_col, images_col
from backend.utils.helpers import api_response, log_audit

disagreement_bp = Blueprint("disagreement_bp", __name__)

@disagreement_bp.route("", methods=["GET"])
def list_disagreements():
    items = list(disagreements_col().find().sort("created_at", -1).limit(50))
    return api_response(success=True, data=items)

@disagreement_bp.route("/<case_id>", methods=["GET"])
def get_disagreement_investigation(case_id):
    disagree = disagreements_col().find_one({"case_id": case_id})
    pred = predictions_col().find_one({"case_id": case_id}, sort=[("created_at", -1)])
    case = cases_col().find_one({"case_id": case_id})
    img = images_col().find_one({"case_id": case_id})

    if not pred:
        return api_response(success=False, error="Case analysis not found", status_code=404)

    investigation_report = {
        "case_id": case_id,
        "image_url": img.get("file_url") if img else None,
        "gradcam_url": pred.get("gradcam_url"),
        "cnn_prediction": pred["cnn_result"]["predicted_class"],
        "cnn_confidence": pred["cnn_result"]["confidence"],
        "xgb_prediction": pred["xgb_result"]["predicted_class"],
        "xgb_confidence": pred["xgb_result"]["confidence"],
        "hybrid_prediction": pred["hybrid_result"]["predicted_class"],
        "hybrid_confidence": pred["hybrid_result"]["confidence"],
        "disagreement_level": pred["hybrid_result"].get("disagreement_level", "Moderate"),
        "image_quality": pred["quality_report"]["quality_category"],
        "ood_status": pred.get("ood_result", {}).get("status", "Familiar-looking input"),
        "prediction_stability": pred.get("reliability_assessment", {}).get("pillars", {}).get("counterfactual_stability", {}).get("score", 75.0),
        "status": disagree.get("status", "Pending Review") if disagree else "Pending Review",
        "conclusion": "Spatial deep features and mucosal run-length texture descriptors exhibit divergence. Expert manual inspection recommended."
    }
    return api_response(success=True, data=investigation_report)

@disagreement_bp.route("/<case_id>/resolve", methods=["POST"])
def resolve_disagreement(case_id):
    data = request.get_json() or {}
    resolved_label = data.get("resolved_label")
    reviewer = data.get("reviewer", "expert@trustgi.org")
    notes = data.get("notes", "")

    if not resolved_label:
        return api_response(success=False, error="resolved_label is required", status_code=400)

    timestamp = datetime.datetime.now(datetime.timezone.utc)
    disagreements_col().update_one(
        {"case_id": case_id},
        {"$set": {"status": "Resolved", "resolved": True, "resolved_by": reviewer, "resolved_label": resolved_label, "notes": notes, "resolved_at": timestamp}}
    )

    cases_col().update_one(
        {"case_id": case_id},
        {"$set": {"review_status": "Resolved - Expert Verified", "verified_category": resolved_label}}
    )

    log_audit("RESOLVE_DISAGREEMENT", reviewer, {"case_id": case_id, "resolved_label": resolved_label})
    return api_response(success=True, message="Disagreement resolved successfully")
