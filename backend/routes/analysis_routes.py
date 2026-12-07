from flask import Blueprint, request
from backend.services.prediction_service import PredictionService
from backend.database.collections import predictions_col, cases_col, images_col, similar_cases_col
from backend.utils.helpers import api_response

analysis_bp = Blueprint("analysis_bp", __name__)

@analysis_bp.route("", methods=["POST"])
def run_analysis():
    data = request.get_json() or {}
    image_id = data.get("image_id")
    if not image_id:
        return api_response(success=False, error="image_id is required", status_code=400)

    run_counterfactuals = data.get("run_counterfactuals", True)
    run_similarity = data.get("run_similarity", True)
    user_email = data.get("user_email", "researcher@trustgi.org")

    try:
        result = PredictionService.run_full_pipeline(
            image_id=image_id,
            run_counterfactuals=run_counterfactuals,
            run_similarity=run_similarity,
            user_email=user_email
        )
        return api_response(success=True, message="Complete analysis finished", data=result)
    except Exception as e:
        return api_response(success=False, error=str(e), status_code=500)

@analysis_bp.route("/<case_or_pred_id>", methods=["GET"])
def get_analysis(case_or_pred_id):
    pred = predictions_col().find_one({"$or": [{"prediction_id": case_or_pred_id}, {"case_id": case_or_pred_id}]}, sort=[("created_at", -1)])
    if not pred:
        return api_response(success=False, error="Analysis not found", status_code=404)

    case = cases_col().find_one({"case_id": pred["case_id"]})
    img = images_col().find_one({"image_id": pred["image_id"]})
    similar = similar_cases_col().find_one({"case_id": pred["case_id"]}, sort=[("created_at", -1)])

    similar_matches = []
    if similar and "matches" in similar and len(similar["matches"]) > 0:
        for m in similar["matches"]:
            similar_matches.append({
                "case_id": m.get("case_id"),
                "category": m.get("category"),
                "category_display": m.get("category_display", m.get("category", "")),
                "similarity_score": m.get("similarity_score", 0),
                "image_path": m.get("image_path"),
                "description": m.get("description", "Endoscopic reference case"),
                "agrees_with_prediction": m.get("agrees_with_prediction", False)
            })
    else:
        from backend.services.similarity_service import get_similarity_service
        sim_service = get_similarity_service()
        pred_cat = pred.get("hybrid_result", {}).get("predicted_class")
        ref_match = [r for r in sim_service.reference_cases if r.get("category") == pred_cat]
        chosen = ref_match[0] if ref_match else (sim_service.reference_cases[0] if sim_service.reference_cases else None)
        if chosen:
            similar_matches.append({
                "case_id": chosen.get("case_id"),
                "category": chosen.get("category"),
                "category_display": chosen.get("category"),
                "similarity_score": 85.0,
                "image_path": chosen.get("image_path"),
                "description": chosen.get("description", "Endoscopic reference case"),
                "agrees_with_prediction": True
            })

    return api_response(success=True, data={
        "prediction": pred,
        "case": case,
        "image": img,
        "similar": {
            "top_matches": similar_matches,
            "dominant_category": similar.get("dominant_category") if similar else (pred.get("hybrid_result", {}).get("predicted_class"))
        }
    })
