import os
from datetime import timedelta

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "trustgi-super-secret-key-medical-ai-2026")
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "trustgi-jwt-secret-key-token-2026")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=24)

    # MongoDB
    MONGO_URI = os.environ.get("MONGO_URI", "mongodb://127.0.0.1:27017/trustgi_db")
    MONGO_DB_NAME = os.environ.get("MONGO_DB_NAME", "trustgi_db")

    # Storage paths
    STORAGE_DIR = os.path.join(BASE_DIR, "storage")
    UPLOAD_FOLDER = os.path.join(STORAGE_DIR, "uploads")
    REFERENCE_FOLDER = os.path.join(STORAGE_DIR, "reference_images")
    REPORTS_FOLDER = os.path.join(STORAGE_DIR, "reports")
    EXPERIMENTS_FOLDER = os.path.join(STORAGE_DIR, "experiments")
    SAVED_MODELS_FOLDER = os.path.join(BASE_DIR, "saved_models")

    MAX_CONTENT_LENGTH = 32 * 1024 * 1024  # 32 MB max
    ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "bmp", "webp"}

    # Standard GI Categories (Aligned with Kvasir dataset)
    GI_CATEGORIES = [
        "esophagitis",
        "polyps",
        "ulcerative_colitis",
        "dyed_lifted_polyps",
        "dyed_resection_margins",
        "normal_cecum",
        "normal_pylorus",
        "normal_z_line"
    ]

    CATEGORY_DISPLAY_NAMES = {
        "esophagitis": "Esophagitis",
        "polyps": "Gastrointestinal Polyps",
        "ulcerative_colitis": "Ulcerative Colitis",
        "dyed_lifted_polyps": "Dyed Lifted Polyps",
        "dyed_resection_margins": "Dyed Resection Margins",
        "normal_cecum": "Normal Cecum (Landmark)",
        "normal_pylorus": "Normal Pylorus (Landmark)",
        "normal_z_line": "Normal Z-Line (EGJ)"
    }

    # OOD and Reliability Config
    OOD_THRESHOLD = 0.55
    DEFAULT_MODEL_VERSION = "v1.2.0-hybrid"

    ROLES = ["Administrator", "Researcher", "Expert Reviewer"]
