from flask import Blueprint, request
from backend.services.prediction_service import PredictionService
from backend.database.collections import predictions_col
from backend.utils.helpers import api_response

prediction_bp = Blueprint("prediction_bp", __name__)

@prediction_bp.route("", methods=["POST"])
def predict():
    data = request.get_json() or {}
    image_id = data.get("image_id")
    if not image_id:
        return api_response(success=False, error="image_id is required", status_code=400)

    try:
        # Basic prediction without full counterfactual heavy runs
        result = PredictionService.run_full_pipeline(
            image_id=image_id,
            run_counterfactuals=False,
            run_similarity=False,
            user_email=data.get("user_email", "researcher@trustgi.org")
        )
        return api_response(success=True, data=result)
    except Exception as e:
        return api_response(success=False, error=str(e), status_code=500)

@prediction_bp.route("/<prediction_id>", methods=["GET"])
def get_prediction(prediction_id):
    pred = predictions_col().find_one({"prediction_id": prediction_id})
    if not pred:
        return api_response(success=False, error="Prediction not found", status_code=404)
    return api_response(success=True, data=pred)
