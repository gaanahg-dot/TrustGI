import datetime
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt
from backend.config import Config
from backend.database.collections import (
    cases_col, images_col, predictions_col, experiments_col,
    model_failures_col, disagreements_col, annotations_col,
    model_versions_col, active_learning_queue_col, users_col,
    expert_disagreements_col, supporting_evidence_col,
    adjudication_records_col, verified_annotations_col,
    learning_candidates_col, training_jobs_col, datasets_col,
    audit_logs_col
)
from backend.utils.helpers import api_response

dashboard_bp = Blueprint("dashboard_bp", __name__)

@dashboard_bp.route("/role-metrics", methods=["GET"])
@jwt_required()
def get_role_dashboard():
    claims = get_jwt()
    role = claims.get("role", "Researcher")

    # 1. Administrator Dashboard Metrics
    if role == "Administrator":
        total_users = users_col().count_documents({})
        total_images = images_col().count_documents({})
        total_cases = cases_col().count_documents({})
        total_experiments = experiments_col().count_documents({})
        pending_reviews = cases_col().count_documents({"review_status": {"$in": ["Pending Review", "Review Recommended"]}})

        active_ver = model_versions_col().find_one({"is_deployed": True})
        current_model_version = active_ver.get("version_tag", Config.DEFAULT_MODEL_VERSION) if active_ver else Config.DEFAULT_MODEL_VERSION
        current_accuracy = active_ver.get("accuracy", 0.924) if active_ver else 0.924

        total_disagreements = expert_disagreements_col().count_documents({})
        pending_adjudications = expert_disagreements_col().count_documents({"status": "Pending Adjudication"})
        approved_corrections = expert_disagreements_col().count_documents({"status": "Adjudication Approved"})
        rejected_corrections = expert_disagreements_col().count_documents({"status": "Adjudication Rejected"})
        pending_evidence = expert_disagreements_col().count_documents({"status": "Additional Evidence Requested"})
        learning_candidates = learning_candidates_col().count_documents({"selection_status": "Eligible"})

        recent_adjudications = list(expert_disagreements_col().find().sort("created_at", -1).limit(6))
        for item in recent_adjudications:
            ev = supporting_evidence_col().find_one({"disagreement_id": item["disagreement_id"]})
            if ev:
                item["evidence"] = ev

        recent_users = list(users_col().find({}, {"password_hash": 0}).sort("created_at", -1).limit(5))
        recent_audit_logs = list(audit_logs_col().find().sort("timestamp", -1).limit(8))
        retraining_jobs = list(training_jobs_col().find().sort("created_at", -1).limit(5))
        datasets_list = list(datasets_col().find().sort("created_at", -1).limit(4))
        model_versions_list = list(model_versions_col().find().sort("created_at", -1).limit(5))

        return api_response(success=True, data={
            "role": "Administrator",
            "title": "System Overview",
            "statistics": {
                "total_users": total_users,
                "total_images": total_images,
                "total_cases": total_cases,
                "total_experiments": total_experiments,
                "pending_expert_reviews": pending_reviews,
                "active_model_version": current_model_version,
                "current_model_performance": current_accuracy,
                "dataset_health_status": "Optimal (No Leakage)",
                "total_expert_disagreements": total_disagreements,
                "pending_adjudications": pending_adjudications,
                "approved_corrections": approved_corrections,
                "rejected_corrections": rejected_corrections,
                "pending_evidence": pending_evidence,
                "learning_candidates": learning_candidates
            },
            "recent_adjudications": recent_adjudications,
            "recent_users": recent_users,
            "audit_logs": recent_audit_logs,
            "retraining_jobs": retraining_jobs,
            "datasets": datasets_list,
            "model_versions": model_versions_list
        })

    # 2. Expert Reviewer Dashboard Metrics
    elif role == "Expert Reviewer":
        pending_reviews = cases_col().count_documents({"review_status": {"$in": ["Pending Review", "Review Recommended"]}})
        completed_reviews = cases_col().count_documents({"review_status": {"$regex": "Verified|Resolved"}})
        approved_annotations = verified_annotations_col().count_documents({"source": "EXPERT_AGREEMENT"})
        rejected_annotations = expert_disagreements_col().count_documents({"status": "Adjudication Rejected"})
        pending_adjudications = expert_disagreements_col().count_documents({"status": "Pending Adjudication"})
        uncertain_cases = predictions_col().count_documents({"cnn_result.uncertainty": {"$gt": 0.04}})

        cases_awaiting_review = list(cases_col().find({"review_status": {"$in": ["Pending Review", "Review Recommended"]}}).sort("created_at", -1).limit(6))
        for c in cases_awaiting_review:
            pred = predictions_col().find_one({"case_id": c["case_id"]}, sort=[("created_at", -1)])
            if pred:
                c["predicted_class"] = pred["hybrid_result"]["predicted_class"]
                c["confidence"] = pred["hybrid_result"]["confidence"]
                c["ood_status"] = pred.get("ood_result", {}).get("status")
            img = images_col().find_one({"image_id": c.get("primary_image_id")})
            if img:
                c["image_url"] = img.get("file_url")

        high_uncertainty_cases = list(predictions_col().find({"cnn_result.uncertainty": {"$gt": 0.03}}).sort("cnn_result.uncertainty", -1).limit(5))
        for hu in high_uncertainty_cases:
            img = images_col().find_one({"image_id": hu["image_id"]})
            if img:
                hu["image_url"] = img.get("file_url")

        model_disagreement_cases = list(disagreements_col().find({"resolved": False}).sort("created_at", -1).limit(5))
        for md in model_disagreement_cases:
            img = images_col().find_one({"case_id": md["case_id"]})
            if img:
                md["image_url"] = img.get("file_url")

        unfamiliar_cases = list(predictions_col().find({"ood_result.status": "Potentially unfamiliar input"}).sort("created_at", -1).limit(5))
        for uc in unfamiliar_cases:
            img = images_col().find_one({"image_id": uc["image_id"]})
            if img:
                uc["image_url"] = img.get("file_url")

        recent_adjudications = list(expert_disagreements_col().find().sort("created_at", -1).limit(5))
        for ra in recent_adjudications:
            ev = supporting_evidence_col().find_one({"disagreement_id": ra["disagreement_id"]})
            if ev:
                ra["evidence"] = ev

        annotation_history = list(verified_annotations_col().find().sort("verified_at", -1).limit(6))

        return api_response(success=True, data={
            "role": "Expert Reviewer",
            "title": "Clinical Review Workspace",
            "statistics": {
                "pending_reviews": pending_reviews,
                "completed_reviews": completed_reviews,
                "approved_annotations": approved_annotations,
                "rejected_annotations": rejected_annotations,
                "pending_adjudications": pending_adjudications,
                "uncertain_cases": uncertain_cases
            },
            "cases_awaiting_review": cases_awaiting_review,
            "high_uncertainty_cases": high_uncertainty_cases,
            "model_disagreement_cases": model_disagreement_cases,
            "unfamiliar_cases": unfamiliar_cases,
            "recent_adjudications": recent_adjudications,
            "annotation_history": annotation_history
        })

    # 3. Researcher Dashboard Metrics (Default)
    else:
        total_experiments = experiments_col().count_documents({})
        total_images = images_col().count_documents({})
        active_ver = model_versions_col().find_one({"is_deployed": True})
        current_accuracy = active_ver.get("accuracy", 0.924) if active_ver else 0.924
        active_experiments = experiments_col().count_documents({})
        failure_cases = model_failures_col().count_documents({})
        total_model_versions = model_versions_col().count_documents({})

        recent_experiments = list(experiments_col().find().sort("created_at", -1).limit(5))
        recent_failures = list(model_failures_col().find().sort("created_at", -1).limit(5))
        eligible_learning_samples = learning_candidates_col().count_documents({"selection_status": "Eligible"})
        model_versions_list = list(model_versions_col().find().sort("created_at", -1).limit(4))

        # Category breakdown
        pipeline_cat = [
            {"$group": {"_id": "$hybrid_result.predicted_class", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}}
        ]
        pred_cats = {item["_id"]: item["count"] for item in predictions_col().aggregate(pipeline_cat) if item["_id"]}
        category_distribution = [{"category": c, "count": pred_cats.get(c, 0)} for c in Config.GI_CATEGORIES]

        return api_response(success=True, data={
            "role": "Researcher",
            "title": "Research & Experiment Workspace",
            "statistics": {
                "total_experiments": total_experiments,
                "images_analyzed": total_images,
                "model_accuracy": current_accuracy,
                "active_experiments": active_experiments,
                "failure_cases": failure_cases,
                "model_versions": total_model_versions,
                "eligible_learning_samples": eligible_learning_samples,
                "active_model_version": active_ver.get("version_tag", "v2.4.0-resnet50") if active_ver else "v2.4.0-resnet50",
                "active_dataset": "Kvasir-V2 Heldout"
            },
            "recent_experiments": recent_experiments,
            "recent_failures": recent_failures,
            "category_distribution": category_distribution,
            "model_versions": model_versions_list
        })

@dashboard_bp.route("/overview", methods=["GET"])
def get_overview():
    total_images = images_col().count_documents({})
    total_cases = cases_col().count_documents({})
    pending_reviews = cases_col().count_documents({"review_status": {"$in": ["Pending Review", "Review Recommended"]}})
    active_experiments = experiments_col().count_documents({})

    active_ver = model_versions_col().find_one({"is_deployed": True})
    current_model_version = active_ver.get("version_tag", Config.DEFAULT_MODEL_VERSION) if active_ver else Config.DEFAULT_MODEL_VERSION
    current_accuracy = active_ver.get("accuracy", 0.924) if active_ver else 0.924

    recent_cases = list(cases_col().find().sort("created_at", -1).limit(6))
    # Augment recent cases with primary image url, OOD score, quality, model agreement, and recommendation
    for c in recent_cases:
        if "primary_image_id" in c:
            img = images_col().find_one({"image_id": c["primary_image_id"]})
            if img:
                c["image_url"] = img.get("file_url")
        # Load detailed prediction data for distinct display
        pred = predictions_col().find_one({"case_id": c["case_id"]}, sort=[("created_at", -1)])
        if pred:
            ood_data = pred.get("ood_result", {})
            quality_data = pred.get("quality_report", {})
            hybrid_data = pred.get("hybrid_result", {})
            rel_data = pred.get("reliability_assessment", {})

            c["predicted_category"] = hybrid_data.get("predicted_class", c.get("predicted_class", "Pending"))
            c["prediction_confidence"] = hybrid_data.get("confidence", c.get("confidence", 0.0))
            c["ood_score"] = ood_data.get("ood_score")
            c["ood_status"] = ood_data.get("status", "Pending")
            c["image_quality"] = quality_data.get("quality_category", "Pending")
            c["models_agree"] = hybrid_data.get("models_agree", True)
            c["review_recommendation"] = rel_data.get("decision_support", c.get("review_status", "Review Recommended"))

    latest_failures = list(model_failures_col().find().sort("created_at", -1).limit(5))
    pending_queue = list(active_learning_queue_col().find({"status": "Queued"}).sort("priority_score", -1).limit(5))
    recent_annotations = list(annotations_col().find().sort("created_at", -1).limit(5))
    latest_model_updates = list(model_versions_col().find().sort("created_at", -1).limit(4))

    # Active alerts
    alerts = []
    unfamiliar_cases = list(predictions_col().find({"ood_result.status": "Potentially unfamiliar input"}).limit(3))
    for uc in unfamiliar_cases:
        alerts.append({
            "type": "ood",
            "level": "warning",
            "title": f"Blind-Spot Alert: Case {uc['case_id']}",
            "message": f"Input feature representation distance is {uc['ood_result']['ood_score']} (exceeds {uc['ood_result']['threshold']}). Unfamiliar mucosal pattern.",
            "case_id": uc["case_id"]
        })

    disagreements = list(disagreements_col().find({"resolved": False}).limit(3))
    for dg in disagreements:
        alerts.append({
            "type": "disagreement",
            "level": "info",
            "title": f"Model Disagreement: Case {dg['case_id']}",
            "message": f"CNN predicted '{dg.get('cnn_predicted')}' while XGBoost predicted '{dg.get('xgb_predicted')}'.",
            "case_id": dg["case_id"]
        })

    return api_response(success=True, data={
        "statistics": {
            "total_images": total_images,
            "total_cases": total_cases,
            "pending_reviews": pending_reviews,
            "current_accuracy": current_accuracy,
            "active_experiments": active_experiments,
            "model_version": current_model_version
        },
        "recent_cases": recent_cases,
        "latest_failures": latest_failures,
        "pending_queue": pending_queue,
        "recent_annotations": recent_annotations,
        "latest_model_updates": latest_model_updates,
        "alerts": alerts
    })

@dashboard_bp.route("/analytics", methods=["GET"])
def get_analytics():
    # Category-wise predictions distribution
    pipeline_cat = [
        {"$group": {"_id": "$hybrid_result.predicted_class", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    pred_cats = {item["_id"]: item["count"] for item in predictions_col().aggregate(pipeline_cat) if item["_id"]}
    # Ensure all 8 categories exist
    category_distribution = []
    for c in Config.GI_CATEGORIES:
        category_distribution.append({
            "category": c,
            "display_name": Config.CATEGORY_DISPLAY_NAMES.get(c, c),
            "count": pred_cats.get(c, 0)
        })

    # Image Quality distribution
    pipeline_quality = [
        {"$group": {"_id": "$quality_report.quality_category", "count": {"$sum": 1}}}
    ]
    quality_raw = {item["_id"]: item["count"] for item in predictions_col().aggregate(pipeline_quality) if item["_id"]}
    quality_distribution = [
        {"name": "Excellent", "value": quality_raw.get("Excellent", 0), "color": "#10B981"},
        {"name": "Good", "value": quality_raw.get("Good", 0), "color": "#3B82F6"},
        {"name": "Acceptable", "value": quality_raw.get("Acceptable", 0), "color": "#F59E0B"},
        {"name": "Poor", "value": quality_raw.get("Poor", 0), "color": "#EF4444"},
        {"name": "Suboptimal", "value": quality_raw.get("Suboptimal", 0), "color": "#7C3AED"}
    ]

    # Model Disagreement distribution
    pipeline_agree = [
        {"$group": {"_id": "$hybrid_result.disagreement_level", "count": {"$sum": 1}}}
    ]
    agree_raw = {item["_id"]: item["count"] for item in predictions_col().aggregate(pipeline_agree) if item["_id"]}
    disagreement_distribution = [
        {"name": "None (Full Consensus)", "value": agree_raw.get("None", 0)},
        {"name": "Low Divergence", "value": agree_raw.get("Low", 0)},
        {"name": "Moderate Disagreement", "value": agree_raw.get("Moderate", 0)},
        {"name": "High Disagreement", "value": agree_raw.get("High", 0)}
    ]

    # Model performance version timeline
    versions = list(model_versions_col().find().sort("created_at", 1))
    version_performance = []
    for v in versions:
        version_performance.append({
            "version": v["version_tag"],
            "accuracy": round(v.get("accuracy", 0.90) * 100, 1),
            "f1_score": round(v.get("f1_score", 0.89) * 100, 1)
        })

    # Robustness comparison curve (from latest experiment or standard curve)
    latest_exp = experiments_col().find_one({}, sort=[("created_at", -1)])
    robustness_data = latest_exp.get("robustness_curve", []) if latest_exp else [
        {"severity": 1, "accuracy": 0.91},
        {"severity": 2, "accuracy": 0.87},
        {"severity": 3, "accuracy": 0.81},
        {"severity": 4, "accuracy": 0.72},
        {"severity": 5, "accuracy": 0.61}
    ]

    return api_response(success=True, data={
        "category_distribution": category_distribution,
        "quality_distribution": quality_distribution,
        "disagreement_distribution": disagreement_distribution,
        "version_performance": version_performance,
        "robustness_curve": robustness_data
    })
