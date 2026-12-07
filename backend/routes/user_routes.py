import datetime
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from backend.database.collections import users_col
from backend.utils.security import role_required, hash_password
from backend.utils.helpers import api_response, log_audit
from backend.config import Config

user_bp = Blueprint("user_bp", __name__)

@user_bp.route("", methods=["GET"])
@jwt_required()
@role_required(["Administrator"])
def list_users():
    users = list(users_col().find({}, {"password_hash": 0}).sort("created_at", -1))
    return api_response(success=True, data=users)

@user_bp.route("/<email>/role", methods=["PUT"])
@jwt_required()
@role_required(["Administrator"])
def update_user_role(email):
    data = request.get_json() or {}
    new_role = data.get("role")
    if new_role not in Config.ROLES:
        return api_response(success=False, error=f"Invalid role. Allowed: {Config.ROLES}", status_code=400)

    admin_email = get_jwt_identity()
    user = users_col().find_one({"email": email})
    if not user:
        return api_response(success=False, error="User not found", status_code=404)

    users_col().update_one({"email": email}, {"$set": {"role": new_role}})
    log_audit("ADMIN_UPDATE_ROLE", admin_email, {"target_user": email, "new_role": new_role})
    return api_response(success=True, message=f"User {email} role updated to {new_role}")

@user_bp.route("/<email>/status", methods=["PUT"])
@jwt_required()
@role_required(["Administrator"])
def update_user_status(email):
    data = request.get_json() or {}
    is_active = data.get("is_active")
    if is_active is None:
        return api_response(success=False, error="is_active boolean required", status_code=400)

    admin_email = get_jwt_identity()
    user = users_col().find_one({"email": email})
    if not user:
        return api_response(success=False, error="User not found", status_code=404)

    users_col().update_one({"email": email}, {"$set": {"is_active": is_active}})
    log_audit("ADMIN_UPDATE_USER_STATUS", admin_email, {"target_user": email, "is_active": is_active})
    return api_response(success=True, message=f"User {email} status updated to {'Active' if is_active else 'Deactivated'}")

@user_bp.route("/create", methods=["POST"])
@jwt_required()
@role_required(["Administrator"])
def create_user():
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    username = data.get("username", "").strip()
    password = data.get("password", "")
    role = data.get("role", "Researcher")
    institution = data.get("institution", "Academic Medical Center")

    if not email or not username or not password:
        return api_response(success=False, error="Email, username, and password are required", status_code=400)

    if users_col().find_one({"$or": [{"email": email}, {"username": username}]}):
        return api_response(success=False, error="User with this email or username already exists", status_code=409)

    pwd_hash = hash_password(password)
    new_user = {
        "email": email,
        "username": username,
        "password_hash": pwd_hash,
        "role": role,
        "institution": institution,
        "created_at": datetime.datetime.now(datetime.timezone.utc),
        "is_active": True
    }
    users_col().insert_one(new_user)
    log_audit("ADMIN_CREATE_USER", get_jwt_identity(), {"email": email, "role": role})
    return api_response(success=True, message=f"User {username} ({email}) created successfully")

@user_bp.route("/<email>/reset-password", methods=["POST"])
@jwt_required()
@role_required(["Administrator"])
def reset_password(email):
    data = request.get_json() or {}
    new_password = data.get("new_password", "TrustGI@2026")
    pwd_hash = hash_password(new_password)
    users_col().update_one({"email": email}, {"$set": {"password_hash": pwd_hash}})
    log_audit("ADMIN_RESET_PASSWORD", get_jwt_identity(), {"target_user": email})
    return api_response(success=True, message=f"Password for {email} reset successfully")
