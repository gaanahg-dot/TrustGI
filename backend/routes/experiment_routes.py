from flask import Blueprint, request
from backend.services.experiment_service import ExperimentService
from backend.database.collections import experiments_col
from backend.utils.helpers import api_response

experiment_bp = Blueprint("experiment_bp", __name__)

@experiment_bp.route("/run", methods=["POST"])
def run_experiment():
    data = request.get_json() or {}
    dataset_name = data.get("dataset_name", "Kvasir-Heldout-Test")
    model_name = data.get("model_name", "Hybrid Classifier")
    corruption_type = data.get("corruption_type", "gaussian_noise")
    severity_level = int(data.get("severity_level", 3))
    selected_categories = data.get("selected_categories", None)
    user_email = data.get("user_email", "researcher@trustgi.org")

    try:
        exp_record = ExperimentService.run_robustness_experiment(
            dataset_name=dataset_name,
            model_name=model_name,
            corruption_type=corruption_type,
            severity_level=severity_level,
            selected_categories=selected_categories,
            user_email=user_email
        )
        return api_response(success=True, message="Experiment completed", data=exp_record, status_code=201)
    except Exception as e:
        return api_response(success=False, error=str(e), status_code=500)

@experiment_bp.route("", methods=["GET"])
def list_experiments():
    exps = list(experiments_col().find().sort("created_at", -1).limit(50))
    return api_response(success=True, data=exps)

@experiment_bp.route("/<experiment_id>", methods=["GET"])
def get_experiment(experiment_id):
    exp = experiments_col().find_one({"experiment_id": experiment_id})
    if not exp:
        return api_response(success=False, error="Experiment not found", status_code=404)
    return api_response(success=True, data=exp)
