from backend.database.connection import Database

def get_collection(name):
    db = Database.get_db()
    return db[name]

# Helper getters
def users_col():
    return get_collection("users")

def cases_col():
    return get_collection("cases")

def images_col():
    return get_collection("images")

def predictions_col():
    return get_collection("predictions")

def quality_reports_col():
    return get_collection("quality_reports")

def similar_cases_col():
    return get_collection("similar_cases")

def counterfactual_results_col():
    return get_collection("counterfactual_results")

def ood_results_col():
    return get_collection("ood_results")

def experiments_col():
    return get_collection("experiments")

def model_failures_col():
    return get_collection("model_failures")

def disagreements_col():
    return get_collection("disagreements")

def annotations_col():
    return get_collection("annotations")

def active_learning_queue_col():
    return get_collection("active_learning_queue")

def model_versions_col():
    return get_collection("model_versions")

def training_jobs_col():
    return get_collection("training_jobs")

def datasets_col():
    return get_collection("datasets")

def drift_reports_col():
    return get_collection("drift_reports")

def audit_logs_col():
    return get_collection("audit_logs")

def notifications_col():
    return get_collection("notifications")

def expert_disagreements_col():
    return get_collection("expert_disagreements")

def supporting_evidence_col():
    return get_collection("supporting_evidence")

def adjudication_records_col():
    return get_collection("adjudication_records")

def verified_annotations_col():
    return get_collection("verified_annotations")

def learning_candidates_col():
    return get_collection("learning_candidates")

def learning_history_col():
    return get_collection("learning_history")
