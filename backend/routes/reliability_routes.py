from flask import Blueprint, request
from PIL import Image
from backend.services.reliability_service import ReliabilityService
from backend.services.counterfactual_service import CounterfactualService
from backend.services.similarity_service import get_similarity_service
from backend.models.ood_detector import get_ood_detector
from backend.models.cnn_model import get_cnn_manager
from backend.database.collections import images_col, predictions_col, cases_col
from backend.utils.helpers import api_response

reliability_bp = Blueprint("reliability_bp", __name__)

@reliability_bp.route("/analyze", methods=["POST"])
def analyze_reliability():
    data = request.get_json() or {}
    case_id = data.get("case_id")
    pred = predictions_col().find_one({"case_id": case_id}, sort=[("created_at", -1)])
    if not pred:
        return api_response(success=False, error="Prediction not found for case", status_code=404)

    return api_response(success=True, data=pred.get("reliability_assessment", {}))

@reliability_bp.route("/counterfactual/analyze", methods=["POST"])
def run_counterfactual():
    data = request.get_json() or {}
    image_id = data.get("image_id")
    img_rec = images_col().find_one({"image_id": image_id})
    if not img_rec:
        img_rec = images_col().find_one({})
    if not img_rec:
        return api_response(success=False, error="Image not found", status_code=404)

    pred = predictions_col().find_one({"image_id": image_id}, sort=[("created_at", -1)])
    if not pred:
        return api_response(success=False, error="Run initial prediction first", status_code=400)

    pil_img = Image.open(img_rec["filepath"]).convert("RGB")
    res = CounterfactualService.run_counterfactual_analysis(pil_img, pred["hybrid_result"], img_rec["case_id"])
    return api_response(success=True, data=res)

@reliability_bp.route("/ood/detect", methods=["POST"])
def detect_ood():
    data = request.get_json() or {}
    image_id = data.get("image_id")
    case_id = data.get("case_id")
    threshold = data.get("threshold", None)

    img_rec = None
    if image_id:
        img_rec = images_col().find_one({"image_id": image_id})
    elif case_id:
        case = cases_col().find_one({"case_id": case_id})
        if case and case.get("primary_image_id"):
            img_rec = images_col().find_one({"image_id": case["primary_image_id"]})
        if not img_rec:
            img_rec = images_col().find_one({"case_id": case_id})

    if not img_rec:
        img_rec = images_col().find_one({})
    if not img_rec:
        return api_response(success=False, error="Image not found", status_code=404)

    pil_img = Image.open(img_rec["filepath"]).convert("RGB")
    cnn_mgr = get_cnn_manager()
    cnn_res = cnn_mgr.predict(pil_img)

    ood_detector = get_ood_detector()
    res = ood_detector.detect(cnn_res["embedding"], custom_threshold=threshold)

    # Retrieve top 4 nearest neighbors from FAISS reference index
    sim_service = get_similarity_service()
    sim_data = sim_service.search_similar(cnn_res["embedding"], top_k=4)
    res["nearest_reference_cases"] = sim_data.get("top_matches", [])
    res["image_metadata"] = {
        "image_id": img_rec["image_id"],
        "case_id": img_rec["case_id"],
        "file_url": img_rec.get("file_url"),
        "dimensions": img_rec.get("dimensions", [512, 512]),
        "file_size": img_rec.get("file_size", 0)
    }

    res["distribution_status"] = res.get("status")
    res["closest_class_centroids"] = [
        {"category": k, "distance": v}
        for k, v in sorted(res.get("all_centroid_distances", {}).items(), key=lambda x: x[1])
    ]
    return api_response(success=True, data=res)

@reliability_bp.route("/ood/send-to-review", methods=["POST"])
def send_to_expert_review():
    data = request.get_json() or {}
    case_id = data.get("case_id")
    ood_score = data.get("ood_score")
    notes = data.get("notes", "Auto-routed to Expert Review due to elevated OOD blind-spot distance.")
    user_email = data.get("user_email", "researcher@trustgi.org")

    case = cases_col().find_one({"case_id": case_id})
    if not case:
        return api_response(success=False, error="Case not found", status_code=404)

    import datetime
    timestamp = datetime.datetime.now(datetime.timezone.utc)
    cases_col().update_one(
        {"case_id": case_id},
        {
            "$set": {
                "review_status": "Review Recommended",
                "ood_flagged": True,
                "ood_score": ood_score
            },
            "$push": {
                "history": {
                    "action": "Enqueued to Expert Review from Blind-Spot Detector",
                    "timestamp": timestamp.isoformat(),
                    "user": user_email,
                    "details": f"OOD Score: {ood_score}. {notes}"
                }
            }
        }
    )
    return api_response(success=True, message=f"Case {case_id} successfully dispatched to Expert Review Queue.")
