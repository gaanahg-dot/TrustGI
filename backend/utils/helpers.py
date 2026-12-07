import uuid
import datetime
from bson import ObjectId
from flask import jsonify
from backend.database.collections import audit_logs_col

def serialize_doc(doc):
    """Recursively converts MongoDB ObjectIds and datetimes to serializable formats"""
    if doc is None:
        return None
    if isinstance(doc, list):
        return [serialize_doc(item) for item in doc]
    if isinstance(doc, dict):
        result = {}
        for k, v in doc.items():
            if k == "_id":
                result["id"] = str(v)
            elif isinstance(v, ObjectId):
                result[k] = str(v)
            elif isinstance(v, (datetime.datetime, datetime.date)):
                result[k] = v.isoformat()
            elif isinstance(v, dict) or isinstance(v, list):
                result[k] = serialize_doc(v)
            else:
                result[k] = v
        return result
    if isinstance(doc, ObjectId):
        return str(doc)
    if isinstance(doc, (datetime.datetime, datetime.date)):
        return doc.isoformat()
    return doc

def api_response(success=True, data=None, message="", error=None, status_code=200):
    payload = {
        "success": success,
        "message": message,
        "data": serialize_doc(data),
        "error": error,
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat()
    }
    return jsonify(payload), status_code

def generate_case_id(prefix="CASE"):
    current_year = datetime.datetime.now().year
    random_part = uuid.uuid4().hex[:6].upper()
    return f"{prefix}-{current_year}-{random_part}"

def log_audit(action, user_email="system", details=None):
    try:
        record = {
            "action": action,
            "user_email": user_email,
            "details": details or {},
            "timestamp": datetime.datetime.now(datetime.timezone.utc)
        }
        audit_logs_col().insert_one(record)
    except Exception as e:
        print(f"Audit log failure: {e}")
