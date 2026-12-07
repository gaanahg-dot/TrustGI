import os
import uuid
import datetime
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from werkzeug.utils import secure_filename
from backend.config import Config
from backend.database.collections import (
    disagreements_col, cases_col, predictions_col,
    expert_disagreements_col, supporting_evidence_col,
    adjudication_records_col, verified_annotations_col,
    learning_candidates_col, learning_history_col
)
from backend.utils.security import role_required
from backend.utils.helpers import api_response, log_audit

adjudication_bp = Blueprint("adjudication_bp", __name__)

ALLOWED_EXTENSIONS = {"pdf", "png", "jpg", "jpeg", "tif", "tiff", "txt", "docx"}

def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

# 1. Expert agrees with AI
@adjudication_bp.route("/cases/<case_id>/agree", methods=["POST"])
@jwt_required()
@role_required(["Expert Reviewer", "Administrator"])
def expert_agree(case_id):
    reviewer_email = get_jwt_identity()
    data = request.get_json() or {}
    notes = data.get("notes", "Expert verified that AI prediction matches clinical presentation.")

    case = cases_col().find_one({"case_id": case_id})
    if not case:
        return api_response(success=False, error="Case not found", status_code=404)

    pred = predictions_col().find_one({"case_id": case_id}, sort=[("created_at", -1)])
    if not pred:
        return api_response(success=False, error="Prediction not found for case", status_code=404)

    ai_predicted = pred["hybrid_result"]["predicted_class"]
    timestamp = datetime.datetime.now(datetime.timezone.utc)
    record_id = f"ADJ-AGREE-{uuid.uuid4().hex[:8].upper()}"

    # Store confirmation record
    adjudication_doc = {
        "record_id": record_id,
        "case_id": case_id,
        "scenario": "EXPERT_AGREED",
        "status": "Expert Verified",
        "original_ai_prediction": ai_predicted,
        "verified_category": ai_predicted,
        "reviewer_id": reviewer_email,
        "verification_timestamp": timestamp,
        "notes": notes,
        "created_at": timestamp
    }
    adjudication_records_col().insert_one(adjudication_doc)

    # Record verified annotation
    verified_annotations_col().insert_one({
        "case_id": case_id,
        "verified_label": ai_predicted,
        "source": "EXPERT_AGREEMENT",
        "adjudicated_by": reviewer_email,
        "verified_at": timestamp
    })

    # Update case status
    cases_col().update_one(
        {"case_id": case_id},
        {
            "$set": {
                "review_status": "Expert Verified",
                "verified_category": ai_predicted,
                "adjudicated_by": reviewer_email,
                "adjudicated_at": timestamp
            },
            "$push": {
                "history": {
                    "action": "Expert Agreed with AI Prediction",
                    "timestamp": timestamp.isoformat(),
                    "user": reviewer_email,
                    "details": f"Confirmed category: {ai_predicted}. Note: {notes}"
                }
            }
        }
    )

    # Also resolve any pending disagreement record if one exists
    disagreements_col().update_one(
        {"case_id": case_id},
        {"$set": {"status": "Resolved", "resolved": True, "resolved_by": reviewer_email, "resolved_label": ai_predicted, "resolved_at": timestamp}}
    )

    log_audit("EXPERT_AGREE_CONFIRMATION", reviewer_email, {"case_id": case_id, "category": ai_predicted})

    return api_response(
        success=True,
        message="Expert Verified Successfully. Case recorded as verified with high consensus.",
        data=adjudication_doc
    )

# 2. Expert disagrees with AI -> Submit Evidence
@adjudication_bp.route("/cases/<case_id>/disagree", methods=["POST"])
@jwt_required()
@role_required(["Expert Reviewer", "Administrator"])
def submit_disagreement_with_evidence(case_id):
    reviewer_email = get_jwt_identity()
    case = cases_col().find_one({"case_id": case_id})
    if not case:
        return api_response(success=False, error="Case not found", status_code=404)

    pred = predictions_col().find_one({"case_id": case_id}, sort=[("created_at", -1)])
    if not pred:
        return api_response(success=False, error="Prediction not found for case", status_code=404)

    ai_predicted = pred["hybrid_result"]["predicted_class"]

    # Read form data (supports multipart/form-data with file attachment)
    proposed_category = request.form.get("proposed_category")
    reason = request.form.get("reason", "").strip()
    evidence_type = request.form.get("evidence_type", "Expert Annotation")
    reviewer_comments = request.form.get("reviewer_comments", "").strip()
    reviewer_confidence = float(request.form.get("reviewer_confidence", 0.90))
    additional_explanation = request.form.get("additional_explanation", "").strip()

    if not proposed_category:
        return api_response(success=False, error="Proposed correct category is required", status_code=400)
    if proposed_category not in Config.GI_CATEGORIES:
        return api_response(success=False, error=f"Invalid category: {proposed_category}", status_code=400)
    if not reason:
        return api_response(success=False, error="Meaningful reason for disagreement is required", status_code=400)

    # Handle attachment if present
    attachment_url = None
    attachment_filename = None
    if "evidence_file" in request.files:
        file = request.files["evidence_file"]
        if file and file.filename and allowed_file(file.filename):
            evidence_dir = os.path.join(Config.UPLOAD_FOLDER, "evidence", case_id)
            os.makedirs(evidence_dir, exist_ok=True)
            fname = f"EVID_{uuid.uuid4().hex[:6]}_{secure_filename(file.filename)}"
            fpath = os.path.join(evidence_dir, fname)
            file.save(fpath)
            attachment_url = f"/uploads/evidence/{case_id}/{fname}"
            attachment_filename = fname

    timestamp = datetime.datetime.now(datetime.timezone.utc)
    disagreement_id = f"DISAGREE-{uuid.uuid4().hex[:8].upper()}"

    evidence_doc = {
        "evidence_id": f"EVID-{uuid.uuid4().hex[:8].upper()}",
        "disagreement_id": disagreement_id,
        "case_id": case_id,
        "evidence_type": evidence_type,
        "attachment_url": attachment_url,
        "attachment_filename": attachment_filename,
        "reason": reason,
        "comments": reviewer_comments,
        "additional_explanation": additional_explanation,
        "reviewer_confidence": reviewer_confidence,
        "submitted_by": reviewer_email,
        "created_at": timestamp
    }
    supporting_evidence_col().insert_one(evidence_doc)

    # Create Expert Disagreement Dossier (PENDING ADJUDICATION)
    disagreement_doc = {
        "disagreement_id": disagreement_id,
        "case_id": case_id,
        "original_ai_prediction": ai_predicted,
        "proposed_category": proposed_category,
        "reviewer_email": reviewer_email,
        "status": "Pending Adjudication",
        "evidence_id": evidence_doc["evidence_id"],
        "reason": reason,
        "reviewer_confidence": reviewer_confidence,
        "created_at": timestamp,
        "history": [
            {
                "stage": "AI Analysis Completed",
                "status": "Completed",
                "timestamp": pred.get("created_at", timestamp).isoformat() if hasattr(pred.get("created_at"), "isoformat") else str(timestamp)
            },
            {
                "stage": "Expert Disagreement Submitted",
                "status": "Completed",
                "timestamp": timestamp.isoformat()
            },
            {
                "stage": "Evidence Validation",
                "status": "Validated",
                "timestamp": timestamp.isoformat()
            },
            {
                "stage": "Pending Adjudication",
                "status": "Awaiting Review",
                "timestamp": timestamp.isoformat()
            }
        ]
    }
    expert_disagreements_col().insert_one(disagreement_doc)

    # Mark case as Pending Adjudication WITHOUT changing the AI prediction!
    cases_col().update_one(
        {"case_id": case_id},
        {
            "$set": {
                "review_status": "Pending Adjudication",
                "pending_disagreement_id": disagreement_id,
                "proposed_category": proposed_category
            },
            "$push": {
                "history": {
                    "action": "Expert Disagreement Filed with Supporting Evidence",
                    "timestamp": timestamp.isoformat(),
                    "user": reviewer_email,
                    "details": f"AI predicted '{ai_predicted}', Expert proposed '{proposed_category}'. Rationale: {reason}"
                }
            }
        }
    )

    log_audit("EXPERT_DISAGREEMENT_SUBMITTED", reviewer_email, {"case_id": case_id, "proposed": proposed_category})

    return api_response(
        success=True,
        message="Disagreement and supporting evidence recorded successfully. Case placed in Pending Adjudication queue.",
        data=disagreement_doc
    )

# 3. Adjudication Decision: Approve / Reject / Request Evidence
@adjudication_bp.route("/<disagreement_id>/decision", methods=["POST"])
@jwt_required()
@role_required(["Administrator", "Expert Reviewer"])
def adjudicate_disagreement(disagreement_id):
    decision_maker = get_jwt_identity()
    claims = get_jwt()
    role = claims.get("role", "Expert Reviewer")

    data = request.get_json() or {}
    decision = data.get("decision") # "Approve", "Reject", "Request Additional Evidence"
    notes = data.get("notes", "").strip()

    if decision not in ["Approve", "Reject", "Request Additional Evidence"]:
        return api_response(success=False, error="Decision must be 'Approve', 'Reject', or 'Request Additional Evidence'", status_code=400)

    disagree = expert_disagreements_col().find_one({"disagreement_id": disagreement_id})
    if not disagree:
        return api_response(success=False, error="Disagreement record not found", status_code=404)

    case_id = disagree["case_id"]
    timestamp = datetime.datetime.now(datetime.timezone.utc)
    adj_id = f"ADJ-DEC-{uuid.uuid4().hex[:8].upper()}"

    history_entry = {
        "adjudicator": decision_maker,
        "role": role,
        "decision": decision,
        "notes": notes,
        "timestamp": timestamp.isoformat()
    }

    if decision == "Approve":
        approved_category = disagree["proposed_category"]
        expert_disagreements_col().update_one(
            {"disagreement_id": disagreement_id},
            {
                "$set": {
                    "status": "Adjudication Approved",
                    "adjudicated_by": decision_maker,
                    "adjudicated_at": timestamp,
                    "resolution_notes": notes
                },
                "$push": {
                    "adjudication_history": history_entry,
                    "history": {
                        "stage": "Adjudication Approved",
                        "status": "Approved",
                        "timestamp": timestamp.isoformat()
                    }
                }
            }
        )
        # Store approved verified annotation
        verified_annotations_col().insert_one({
            "case_id": case_id,
            "disagreement_id": disagreement_id,
            "original_ai_prediction": disagree["original_ai_prediction"],
            "verified_label": approved_category,
            "adjudicated_by": decision_maker,
            "verified_at": timestamp,
            "is_correction": True,
            "eligible_for_learning": True
        })
        # Add to eligible learning candidate pool
        learning_candidates_col().update_one(
            {"case_id": case_id},
            {
                "$set": {
                    "case_id": case_id,
                    "verified_category": approved_category,
                    "original_ai_prediction": disagree["original_ai_prediction"],
                    "adjudication_id": adj_id,
                    "selection_status": "Eligible", # Eligible for retraining selection
                    "eligible_since": timestamp
                }
            },
            upsert=True
        )
        # Update case
        cases_col().update_one(
            {"case_id": case_id},
            {
                "$set": {
                    "review_status": "Expert Verified (Correction Approved)",
                    "verified_category": approved_category,
                    "adjudicated_by": decision_maker,
                    "adjudicated_at": timestamp
                },
                "$push": {
                    "history": {
                        "action": "Expert Correction Approved by Adjudicator",
                        "timestamp": timestamp.isoformat(),
                        "user": decision_maker,
                        "details": f"Approved verified category '{approved_category}'. Enrolled into active learning candidate pool."
                    }
                }
            }
        )
    elif decision == "Reject":
        expert_disagreements_col().update_one(
            {"disagreement_id": disagreement_id},
            {
                "$set": {
                    "status": "Adjudication Rejected",
                    "adjudicated_by": decision_maker,
                    "adjudicated_at": timestamp,
                    "rejection_reason": notes
                },
                "$push": {
                    "adjudication_history": history_entry,
                    "history": {
                        "stage": "Adjudication Rejected",
                        "status": "Rejected",
                        "timestamp": timestamp.isoformat()
                    }
                }
            }
        )
        # Preserve original AI prediction as active label
        cases_col().update_one(
            {"case_id": case_id},
            {
                "$set": {
                    "review_status": "Disagreement Rejected (Original AI Retained)",
                    "adjudicated_by": decision_maker,
                    "adjudicated_at": timestamp
                },
                "$push": {
                    "history": {
                        "action": "Expert Correction Rejected by Adjudicator",
                        "timestamp": timestamp.isoformat(),
                        "user": decision_maker,
                        "details": f"Correction rejected. Retained original AI prediction '{disagree['original_ai_prediction']}'. Reason: {notes}"
                    }
                }
            }
        )
    else: # Request Additional Evidence
        expert_disagreements_col().update_one(
            {"disagreement_id": disagreement_id},
            {
                "$set": {
                    "status": "Additional Evidence Requested",
                    "evidence_request_notes": notes,
                    "evidence_requested_by": decision_maker,
                    "evidence_requested_at": timestamp
                },
                "$push": {
                    "adjudication_history": history_entry,
                    "history": {
                        "stage": "Evidence Validation",
                        "status": "Additional Evidence Required",
                        "timestamp": timestamp.isoformat()
                    }
                }
            }
        )
        cases_col().update_one(
            {"case_id": case_id},
            {
                "$set": {"review_status": "Evidence Requested"},
                "$push": {
                    "history": {
                        "action": "Additional Evidence Requested by Adjudicator",
                        "timestamp": timestamp.isoformat(),
                        "user": decision_maker,
                        "details": f"Notes: {notes}"
                    }
                }
            }
        )

    log_audit("ADJUDICATION_DECISION", decision_maker, {"disagreement_id": disagreement_id, "decision": decision})
    return api_response(success=True, message=f"Adjudication decision '{decision}' recorded successfully.")

# 4. List all adjudications with status tracking
@adjudication_bp.route("", methods=["GET"])
@jwt_required()
def list_adjudications():
    status = request.args.get("status")
    query = {}
    if status and status != "all":
        query["status"] = status

    items = list(expert_disagreements_col().find(query).sort("created_at", -1).limit(50))
    for item in items:
        evidence = supporting_evidence_col().find_one({"disagreement_id": item["disagreement_id"]})
        if evidence:
            item["evidence"] = evidence
    return api_response(success=True, data=items)

# 5. Get Adjudication Dossier with full audit trail and evidence
@adjudication_bp.route("/<disagreement_id>", methods=["GET"])
@jwt_required()
def get_adjudication_dossier(disagreement_id):
    disagree = expert_disagreements_col().find_one({"disagreement_id": disagreement_id})
    if not disagree:
        return api_response(success=False, error="Disagreement dossier not found", status_code=404)

    evidence = supporting_evidence_col().find_one({"disagreement_id": disagreement_id})
    pred = predictions_col().find_one({"case_id": disagree["case_id"]}, sort=[("created_at", -1)])
    case = cases_col().find_one({"case_id": disagree["case_id"]})

    return api_response(success=True, data={
        "disagreement": disagree,
        "evidence": evidence,
        "prediction": pred,
        "case": case
    })
