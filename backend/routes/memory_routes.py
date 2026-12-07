from flask import Blueprint, request
from PIL import Image
from backend.services.similarity_service import get_similarity_service
from backend.models.cnn_model import get_cnn_manager
from backend.database.collections import images_col, predictions_col
from backend.utils.helpers import api_response

memory_bp = Blueprint("memory_bp", __name__)

@memory_bp.route("/search", methods=["POST"])
def search_similar():
    data = request.get_json() or {}
    image_id = data.get("image_id")
    top_k = data.get("top_k", 6)

    img_rec = images_col().find_one({"image_id": image_id})
    if not img_rec:
        return api_response(success=False, error="Image not found", status_code=404)

    pil_img = Image.open(img_rec["filepath"]).convert("RGB")
    cnn_mgr = get_cnn_manager()
    cnn_res = cnn_mgr.predict(pil_img)

    pred = predictions_col().find_one({"image_id": image_id}, sort=[("created_at", -1)])
    pred_class = pred["hybrid_result"]["predicted_class"] if pred else None

    sim_service = get_similarity_service()
    res = sim_service.search_similar(cnn_res["embedding"], query_predicted_class=pred_class, top_k=top_k)
    return api_response(success=True, data=res)

@memory_bp.route("/reference-gallery", methods=["GET"])
def get_gallery():
    sim_service = get_similarity_service()
    cases = sim_service.reference_cases
    # Format gallery cards
    cards = []
    for c in cases:
        cards.append({
            "case_id": c["case_id"],
            "category": c["category"],
            "image_path": c["image_path"],
            "description": c.get("description", "Endoscopic reference case")
        })
    return api_response(success=True, data=cards)
