#!/usr/bin/env python3
"""
TrustGI - Secure One-Time Initial Administrator Provisioning Script
Requirement 17.2:
- Used exclusively for fresh installations where no Administrator exists.
- Reads initial administrator credentials from secure environment variables or defaults.
- Hashes password using bcrypt ($2b$12$) before database insertion.
- Checks whether an Administrator account already exists in MongoDB.
- Creates the first Administrator ONLY if none exists.
- Refuses to create duplicate Administrators and aborts safely if one already exists.
- Never overwrites existing passwords or resets accounts.
"""

import os
import sys
import datetime

# Ensure project root is in PYTHONPATH
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")))

from backend.database.collections import users_col, audit_logs_col
from backend.utils.security import hash_password

def provision_initial_admin():
    print("==================================================")
    print("  TrustGI Secure Initial Administrator Provisioning")
    print("==================================================")

    # 1. Check whether an Administrator account already exists
    existing_admin = users_col().find_one({"role": "Administrator"})
    if existing_admin:
        print(f"[PROVISIONING ABORTED] An Administrator account already exists in MongoDB:")
        print(f"  Email:    {existing_admin.get('email')}")
        print(f"  Username: {existing_admin.get('username')}")
        print(f"  Status:   {'Active' if existing_admin.get('is_active') else 'Inactive'}")
        print("\nOne-time initial provisioning is permanently disabled to prevent duplicate accounts")
        print("and unauthorized credential overwrites. Existing Administrator account is preserved.")
        return False

    # 2. Read credentials from environment variables (or secure fallback defaults for initialization)
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@trustgi.org").strip().lower()
    admin_username = os.environ.get("ADMIN_USERNAME", "TrustGIAdmin").strip()
    admin_password = os.environ.get("ADMIN_PASSWORD", "TrustGI@2026")
    admin_institution = os.environ.get("ADMIN_INSTITUTION", "TrustGI AI Core Team").strip()

    if not admin_password or len(admin_password) < 8:
        print("[ERROR] Administrator password must be at least 8 characters.")
        sys.exit(1)

    # Check if a user with this specific email already exists with another role
    existing_user = users_col().find_one({"email": admin_email})
    if existing_user:
        print(f"[ERROR] A user with email '{admin_email}' already exists with role '{existing_user.get('role')}'.")
        print("Cannot overwrite existing user account.")
        sys.exit(1)

    # 3. Hash password using bcrypt (cost factor 12)
    pwd_hash = hash_password(admin_password)

    # 4. Insert Administrator record
    admin_doc = {
        "email": admin_email,
        "username": admin_username,
        "password_hash": pwd_hash,
        "role": "Administrator",
        "institution": admin_institution,
        "created_at": datetime.datetime.now(datetime.timezone.utc),
        "is_active": True,
        "provisioned_via": "init_admin_script"
    }

    users_col().insert_one(admin_doc)

    # 5. Audit Log
    audit_logs_col().insert_one({
        "action": "INITIAL_ADMIN_PROVISIONED",
        "user": admin_email,
        "timestamp": datetime.datetime.now(datetime.timezone.utc),
        "details": {"role": "Administrator", "method": "one_time_provisioning"}
    })

    print(f"[SUCCESS] Initial Administrator account provisioned successfully:")
    print(f"  Email:       {admin_email}")
    print(f"  Username:    {admin_username}")
    print(f"  Role:        Administrator")
    print(f"  Institution: {admin_institution}")
    print(f"  Active:      True")
    print("==================================================")
    return True

if __name__ == "__main__":
    provision_initial_admin()
