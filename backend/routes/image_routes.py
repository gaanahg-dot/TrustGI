from flask import Blueprint, request
from backend.services.image_service import ImageService
from backend.database.collections import images_col
from backend.utils.helpers import api_response
from backend.utils.validators import allowed_file

image_bp = Blueprint("image_bp", __name__)

@image_bp.route("/upload", methods=["POST"])
def upload_single():
    if "image" not in request.files:
        return api_response(success=False, error="No image file provided in request", status_code=400)

    file = request.files["image"]
    if file.filename == "":
        return api_response(success=False, error="Empty filename", status_code=400)

    if not allowed_file(file.filename):
        return api_response(success=False, error="File extension not allowed", status_code=400)

    case_id = request.form.get("case_id", None)
    notes = request.form.get("notes", "")
    user_email = request.form.get("user_email", "researcher@trustgi.org")

    try:
        result = ImageService.save_uploaded_file(file, case_id=case_id, notes=notes, user_email=user_email)
        return api_response(success=True, message="Image uploaded successfully", data=result, status_code=201)
    except Exception as e:
        return api_response(success=False, error=str(e), status_code=400)

@image_bp.route("/batch", methods=["POST"])
def upload_batch():
    files = request.files.getlist("images")
    if not files:
        return api_response(success=False, error="No images provided for batch upload", status_code=400)

    case_id = request.form.get("case_id", None)
    user_email = request.form.get("user_email", "researcher@trustgi.org")

    uploaded_records = []
    errors = []

    for f in files:
        if f.filename == "" or not allowed_file(f.filename):
            continue
        try:
            res = ImageService.save_uploaded_file(f, case_id=case_id, user_email=user_email)
            uploaded_records.append(res)
        except Exception as e:
            errors.append({"filename": f.filename, "error": str(e)})

    return api_response(
        success=True,
        message=f"Batch processed. Uploaded {len(uploaded_records)} images.",
        data={
            "uploaded": uploaded_records,
            "errors": errors
        }
    )

@image_bp.route("", methods=["GET"])
def list_images():
    case_id = request.args.get("case_id", None)
    query = {"case_id": case_id} if case_id else {}
    items = list(images_col().find(query).sort("created_at", -1).limit(50))
    return api_response(success=True, data=items)

@image_bp.route("/<image_id>", methods=["GET"])
def get_image(image_id):
    img = images_col().find_one({"image_id": image_id})
    if not img:
        return api_response(success=False, error="Image not found", status_code=404)
    return api_response(success=True, data=img)
