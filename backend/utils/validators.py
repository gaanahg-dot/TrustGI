import os
import re
from PIL import Image
from backend.config import Config

def allowed_file(filename: str) -> bool:
    if "." not in filename:
        return False
    ext = filename.rsplit(".", 1)[1].lower()
    return ext in Config.ALLOWED_EXTENSIONS

def validate_image_file(file_storage_or_path):
    """
    Validates whether the uploaded file is a readable image and conforms to format rules.
    Returns (is_valid: bool, error_message: str, dimensions: tuple)
    """
    try:
        if isinstance(file_storage_or_path, str):
            with Image.open(file_storage_or_path) as img:
                img.verify()
            with Image.open(file_storage_or_path) as img:
                return True, None, img.size
        else:
            file_storage_or_path.seek(0)
            img = Image.open(file_storage_or_path)
            img.verify()
            file_storage_or_path.seek(0)
            img = Image.open(file_storage_or_path)
            size = img.size
            file_storage_or_path.seek(0)
            return True, None, size
    except Exception as e:
        return False, f"Corrupted or invalid image format: {str(e)}", None

def sanitize_pseudonym(case_id: str) -> str:
    """Ensure pseudonymized case identifier format e.g. CASE-2026-XXXX"""
    cleaned = re.sub(r"[^A-Za-z0-9\-_]", "", case_id)
    return cleaned if cleaned else "CASE-ANON"
