import datetime
from flask import Blueprint, request
from backend.utils.helpers import api_response, log_audit
from backend.database.collections import audit_logs_col

settings_bp = Blueprint("settings_bp", __name__)

_DEFAULT_SETTINGS = {
    "model_fusion": {
        "cnn_weight": 0.65,
        "xgboost_weight": 0.35,
        "fusion_strategy": "Soft-Voting Confidence Weighted"
    },
    "reliability_thresholds": {
        "ood_threshold": 0.55,
        "uncertainty_threshold": 0.04,
        "confidence_threshold": 0.70
    },
    "storage": {
        "enable_alerts": True,
        "max_upload_mb": 32,
        "dataset_cache_dir": "backend/storage"
    },
    "audit_lineage": [
        {
            "timestamp": "2026-11-14 00:00 UTC",
            "user": "admin@trustgi.org",
            "changes": "Baseline deployment: CNN 65%, XGBoost 35%, OOD 0.55, Uncertainty 0.04"
        }
    ]
}

@settings_bp.route("", methods=["GET"])
def get_settings():
    return api_response(success=True, data=_DEFAULT_SETTINGS)

@settings_bp.route("", methods=["POST"])
def update_settings():
    data = request.get_json() or {}
    cnn = data.get("cnn_weight", _DEFAULT_SETTINGS["model_fusion"]["cnn_weight"])
    xgb = data.get("xgboost_weight", _DEFAULT_SETTINGS["model_fusion"]["xgboost_weight"])
    ood = data.get("ood_threshold", _DEFAULT_SETTINGS["reliability_thresholds"]["ood_threshold"])
    unc = data.get("uncertainty_threshold", _DEFAULT_SETTINGS["reliability_thresholds"]["uncertainty_threshold"])
    user = data.get("user", "admin@trustgi.org")

    _DEFAULT_SETTINGS["model_fusion"]["cnn_weight"] = float(cnn)
    _DEFAULT_SETTINGS["model_fusion"]["xgboost_weight"] = float(xgb)
    _DEFAULT_SETTINGS["reliability_thresholds"]["ood_threshold"] = float(ood)
    _DEFAULT_SETTINGS["reliability_thresholds"]["uncertainty_threshold"] = float(unc)

    entry = {
        "timestamp": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "user": user,
        "changes": f"Updated weights: CNN {int(cnn*100)}%, XGB {int(xgb*100)}%, OOD {ood}, Uncertainty {unc}"
    }
    _DEFAULT_SETTINGS["audit_lineage"].insert(0, entry)

    log_audit("UPDATE_SETTINGS", user, {"changes": entry["changes"]})
    return api_response(success=True, message="Platform configuration updated successfully", data=_DEFAULT_SETTINGS)
