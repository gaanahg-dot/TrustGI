from flask import Blueprint, request
from backend.services.failure_service import FailureService
from backend.utils.helpers import api_response

failure_bp = Blueprint("failure_bp", __name__)

@failure_bp.route("", methods=["GET"])
def get_failures():
    category = request.args.get("category")
    error_type = request.args.get("error_type")
    model_name = request.args.get("model_name")
    analytics = FailureService.get_failure_analytics(
        category=category,
        error_type=error_type,
        model_name=model_name
    )
    return api_response(success=True, data=analytics)

@failure_bp.route("/<failure_id>", methods=["GET"])
def get_failure_detail(failure_id):
    detail = FailureService.get_failure_detail(failure_id)
    if not detail:
        return api_response(success=False, error="Failure record not found", status_code=404)
    return api_response(success=True, data=detail)
