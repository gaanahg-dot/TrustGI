import datetime
from flask import Blueprint, request
from backend.database.collections import cases_col, images_col, predictions_col
from backend.utils.helpers import api_response, log_audit

case_bp = Blueprint("case_bp", __name__)

@case_bp.route("", methods=["GET"])
def list_cases():
    search = request.args.get("search", "").strip()
    status = request.args.get("status", "")
    review_status = request.args.get("review_status", "")

    query = {}
    if search:
        query["$or"] = [
            {"case_id": {"$regex": search, "$options": "i"}},
            {"predicted_class": {"$regex": search, "$options": "i"}},
            {"notes": {"$regex": search, "$options": "i"}}
        ]
    if status:
        query["status"] = status
    if review_status:
        query["review_status"] = review_status

    cases = list(cases_col().find(query).sort("created_at", -1).limit(100))
    return api_response(success=True, data=cases)

@case_bp.route("/<case_id>", methods=["GET"])
def get_case(case_id):
    case = cases_col().find_one({"case_id": case_id})
    if not case:
        return api_response(success=False, error="Case not found", status_code=404)

    # Retrieve all related images and predictions
    images = list(images_col().find({"case_id": case_id}).sort("created_at", -1))
    preds = list(predictions_col().find({"case_id": case_id}).sort("created_at", -1))

    return api_response(success=True, data={
        "case": case,
        "images": images,
        "predictions": preds,
        "timeline": case.get("history", [])
    })

@case_bp.route("/<case_id>", methods=["PUT"])
def update_case(case_id):
    data = request.get_json() or {}
    notes = data.get("notes")
    review_status = data.get("review_status")
    user_email = data.get("user_email", "researcher@trustgi.org")

    update_fields = {}
    if notes is not None:
        update_fields["notes"] = notes
    if review_status is not None:
        update_fields["review_status"] = review_status

    if not update_fields:
        return api_response(success=False, error="No update fields provided", status_code=400)

    update_fields["updated_at"] = datetime.datetime.now(datetime.timezone.utc)

    history_entry = {
        "action": "Case Metadata Updated",
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "user": user_email,
        "details": f"Updated: {list(update_fields.keys())}"
    }

    res = cases_col().update_one(
        {"case_id": case_id},
        {"$set": update_fields, "$push": {"history": history_entry}}
    )
    if res.matched_count == 0:
        return api_response(success=False, error="Case not found", status_code=404)

    log_audit("UPDATE_CASE", user_email, {"case_id": case_id, "updates": update_fields})
    return api_response(success=True, message="Case updated successfully")
