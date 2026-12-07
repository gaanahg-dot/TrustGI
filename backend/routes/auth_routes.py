import re
import datetime
from flask import Blueprint, request
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity, get_jwt
from backend.database.collections import users_col
from backend.utils.security import hash_password, verify_password
from backend.utils.helpers import api_response, log_audit
from backend.config import Config

auth_bp = Blueprint("auth_bp", __name__)

EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")

@auth_bp.route("/register", methods=["POST"])
def register():
    """
    Requirements 16.3, 16.4, 17.3, 17.4:
    - Expected fields: Full name (username), Email address, Password, Confirm password (validated in frontend/backend).
    - Email format validation.
    - Password minimum length validation (>= 8 chars).
    - Duplicate email check (409 Conflict).
    - Default role is strictly enforced by the backend as 'Researcher'.
      Clients CANNOT select Administrator or Expert Reviewer.
    - User is saved in MongoDB with bcrypt hash.
    - No automatic authentication token is issued.
    - Returns: 'Account created successfully! Please log in with your registered email and password.'
    """
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    username = data.get("username", "").strip()
    password = data.get("password", "")
    confirm_password = data.get("confirm_password", "")
    institution = data.get("institution", "Academic Medical Center").strip()

    # 1. Required field validation
    if not email or not username or not password:
        return api_response(
            success=False,
            error="Full name, email address, and password are required.",
            status_code=400
        )

    # 2. Email format validation
    if not EMAIL_REGEX.match(email):
        return api_response(
            success=False,
            error="Please enter a valid email address.",
            status_code=400
        )

    # 3. Password requirements (minimum 8 characters)
    if len(password) < 8:
        return api_response(
            success=False,
            error="Password must be at least 8 characters long.",
            status_code=400
        )

    # 4. Password confirmation check (if confirm_password was passed)
    if confirm_password and password != confirm_password:
        return api_response(
            success=False,
            error="Passwords do not match.",
            status_code=400
        )

    # 5. Duplicate email check
    if users_col().find_one({"email": email}):
        return api_response(
            success=False,
            error="An account with this email address already exists. Please log in with your credentials.",
            status_code=409
        )

    # 6. ENFORCE Researcher role: Backend strictly sets Researcher
    # Prevent unauthorized privilege escalation even if client supplies 'role'
    enforced_role = "Researcher"

    # 7. Hash password using bcrypt (cost factor 12)
    pwd_hash = hash_password(password)

    new_user = {
        "email": email,
        "username": username,
        "password_hash": pwd_hash,
        "role": enforced_role,
        "institution": institution or "Academic Medical Center",
        "created_at": datetime.datetime.now(datetime.timezone.utc),
        "is_active": True
    }
    users_col().insert_one(new_user)

    log_audit("USER_REGISTER", email, {"role": enforced_role, "institution": institution})

    # 8. Return success response WITHOUT automatic login token
    return api_response(
        success=True,
        message="Account created successfully! Please log in with your registered email and password.",
        data={
            "user": {
                "email": email,
                "username": username,
                "role": enforced_role,
                "institution": institution
            }
        },
        status_code=201
    )

@auth_bp.route("/login", methods=["POST"])
def login():
    """
    Requirements 16.5, 16.6, 17.7:
    - Manual login with email and password.
    - Verifies credentials using bcrypt checkpw.
    - Verifies account is active.
    - Generates and returns JWT token with role claims on successful authentication.
    """
    data = request.get_json() or {}
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not email or not password:
        return api_response(success=False, error="Email and password are required.", status_code=400)

    user = users_col().find_one({"email": email})
    if not user or not verify_password(password, user.get("password_hash", "")):
        return api_response(success=False, error="Invalid email address or password.", status_code=401)

    if not user.get("is_active", True):
        return api_response(
            success=False,
            error="This account has been deactivated. Please contact a platform administrator.",
            status_code=403
        )

    user_role = user.get("role", "Researcher")
    user_name = user.get("username", "")

    access_token = create_access_token(
        identity=email,
        additional_claims={"role": user_role, "username": user_name}
    )

    log_audit("USER_LOGIN", email, {"role": user_role})

    return api_response(
        success=True,
        message="Login successful",
        data={
            "token": access_token,
            "user": {
                "email": user["email"],
                "username": user_name,
                "role": user_role,
                "institution": user.get("institution", "Academic Medical Center")
            }
        }
    )

@auth_bp.route("/switch-role", methods=["POST"])
@jwt_required()
def switch_active_role():
    """
    Requirement 17.8:
    - Protect against privilege escalation.
    - Only users whose actual registered account in the database is an Administrator
      may switch perspectives for testing/demonstration purposes.
    - Researchers and Expert Reviewers cannot escalate privileges to Administrator.
    """
    data = request.get_json() or {}
    new_role = data.get("role")
    if new_role not in Config.ROLES:
        return api_response(success=False, error=f"Invalid role. Allowed: {', '.join(Config.ROLES)}", status_code=400)

    current_email = get_jwt_identity()
    user = users_col().find_one({"email": current_email})
    if not user:
        return api_response(success=False, error="User not found", status_code=404)

    # Privilege escalation guard: Only real administrators can switch to Administrator
    if new_role == "Administrator" and user.get("role") != "Administrator":
        return api_response(
            success=False,
            error="Unauthorized privilege escalation: Only designated Administrators may assume the Administrator role.",
            status_code=403
        )

    # Issue a newly signed JWT carrying the requested view role
    new_token = create_access_token(
        identity=current_email,
        additional_claims={"role": new_role, "username": user.get("username", "")}
    )

    log_audit("SWITCH_ROLE", current_email, {"previous_role": user.get("role"), "new_role": new_role})

    return api_response(
        success=True,
        message=f"Switched view to {new_role} successfully",
        data={
            "token": new_token,
            "user": {
                "email": current_email,
                "username": user.get("username"),
                "role": new_role,
                "institution": user.get("institution", "Academic Medical Center")
            }
        }
    )

@auth_bp.route("/profile", methods=["GET"])
@jwt_required()
def profile():
    identity = get_jwt_identity()
    user = users_col().find_one({"email": identity}, {"password_hash": 0})
    if not user:
        return api_response(success=False, error="User not found", status_code=404)

    return api_response(success=True, data=user)
