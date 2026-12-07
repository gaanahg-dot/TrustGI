import os
import uuid
import datetime
from PIL import Image
from backend.config import Config
from backend.database.collections import images_col, cases_col
from backend.utils.validators import validate_image_file, sanitize_pseudonym
from backend.utils.helpers import generate_case_id

class ImageService:
    @staticmethod
    def save_uploaded_file(file_storage, case_id=None, notes="", user_email="researcher@trustgi.org"):
        if not case_id:
            case_id = generate_case_id()
        else:
            case_id = sanitize_pseudonym(case_id)

        case_dir = os.path.join(Config.UPLOAD_FOLDER, case_id)
        os.makedirs(case_dir, exist_ok=True)

        image_id = f"IMG-{uuid.uuid4().hex[:8].upper()}"
        ext = file_storage.filename.rsplit(".", 1)[1].lower() if "." in file_storage.filename else "jpg"
        filename = f"{image_id}.{ext}"
        filepath = os.path.join(case_dir, filename)

        file_storage.save(filepath)

        # Validate saved file
        is_valid, err, dimensions = validate_image_file(filepath)
        if not is_valid:
            if os.path.exists(filepath):
                os.remove(filepath)
            raise ValueError(err)

        rel_url = f"/uploads/{case_id}/{filename}"

        # Save image record
        image_doc = {
            "image_id": image_id,
            "case_id": case_id,
            "filename": filename,
            "filepath": filepath,
            "file_url": rel_url,
            "dimensions": dimensions,
            "file_size": os.path.getsize(filepath),
            "created_at": datetime.datetime.now(datetime.timezone.utc),
            "uploader": user_email
        }
        images_col().insert_one(image_doc)

        # Ensure case record exists
        existing_case = cases_col().find_one({"case_id": case_id})
        if not existing_case:
            case_doc = {
                "case_id": case_id,
                "created_at": datetime.datetime.now(datetime.timezone.utc),
                "primary_image_id": image_id,
                "status": "Uploaded",
                "notes": notes,
                "uploader": user_email,
                "review_status": "Pending Analysis",
                "history": [
                    {
                        "action": "Image Uploaded",
                        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
                        "user": user_email,
                        "details": f"File {filename} ({dimensions[0]}x{dimensions[1]})"
                    }
                ]
            }
            cases_col().insert_one(case_doc)

        return {
            "image_id": image_id,
            "case_id": case_id,
            "file_url": rel_url,
            "dimensions": dimensions,
            "filepath": filepath
        }
