import os
import uuid
import datetime
from PIL import Image
import cv2
import numpy as np

from backend.config import Config
from backend.models.cnn_model import get_cnn_manager
from backend.models.glrlm import extract_glrlm_and_texture_features
from backend.models.xgboost_model import get_xgboost_manager
from backend.models.hybrid_model import get_hybrid_classifier
from backend.models.gradcam import get_gradcam
from backend.models.ood_detector import get_ood_detector
from backend.services.quality_service import ImageQualityAssessmentService
from backend.services.similarity_service import get_similarity_service
from backend.services.counterfactual_service import CounterfactualService
from backend.services.reliability_service import ReliabilityService
from backend.database.collections import (
    cases_col, images_col, predictions_col, quality_reports_col,
    ood_results_col, similar_cases_col, counterfactual_results_col,
    disagreements_col
)
from backend.utils.helpers import log_audit

class PredictionService:
    @classmethod
    def run_full_pipeline(cls, image_id, run_counterfactuals=True, run_similarity=True, user_email="researcher@trustgi.org"):
        img_record = images_col().find_one({"image_id": image_id})
        if not img_record:
            raise ValueError(f"Image not found with ID {image_id}")

        case_id = img_record["case_id"]
        filepath = img_record["filepath"]

        pil_image = Image.open(filepath).convert("RGB")

        # 1. Image Quality Assessment
        quality_data = ImageQualityAssessmentService.assess_quality(pil_image)
        quality_score_ratio = quality_data["overall_score"] / 100.0

        # 2. CNN Prediction & Deep Feature Extraction
        cnn_manager = get_cnn_manager()
        cnn_result = cnn_manager.predict(pil_image)

        # 3. Grad-CAM Generation
        gradcam = get_gradcam(cnn_manager)
        cam_out = gradcam.generate_cam(pil_image)

        # Save Grad-CAM image
        cam_filename = f"gradcam_{image_id}.jpg"
        cam_path = os.path.join(Config.UPLOAD_FOLDER, case_id, cam_filename)
        cv2.imwrite(cam_path, cv2.cvtColor(cam_out["overlay"], cv2.COLOR_RGB2BGR))
        gradcam_url = f"/uploads/{case_id}/{cam_filename}"

        # 4. GLRLM Texture Extraction + XGBoost Prediction
        img_np = np.array(pil_image)
        glrlm_feats = extract_glrlm_and_texture_features(img_np)
        xgb_manager = get_xgboost_manager()
        xgb_result = xgb_manager.predict(glrlm_feats)

        # 5. Hybrid Classification
        hybrid_classifier = get_hybrid_classifier()
        hybrid_result = hybrid_classifier.combine_predictions(
            cnn_result, xgb_result, quality_score=quality_score_ratio
        )

        # 6. OOD Detection (Blind-Spot Detection)
        ood_detector = get_ood_detector()
        ood_result = ood_detector.detect(cnn_result["embedding"])

        # 7. Similar Case Retrieval (GI Pattern Memory)
        similarity_data = None
        if run_similarity:
            sim_service = get_similarity_service()
            similarity_data = sim_service.search_similar(
                cnn_result["embedding"],
                query_predicted_class=hybrid_result["predicted_class"],
                top_k=6
            )

        # 8. Counterfactual Analysis
        counterfactual_data = None
        if run_counterfactuals:
            counterfactual_data = CounterfactualService.run_counterfactual_analysis(
                pil_image, hybrid_result, case_id
            )

        # 9. Composite AI Reliability Assessment
        reliability_data = ReliabilityService.evaluate_reliability(
            quality_data, cnn_result, hybrid_result, ood_result, counterfactual_data
        )

        # 10. Persist to MongoDB
        timestamp = datetime.datetime.now(datetime.timezone.utc)
        prediction_id = f"PRED-{uuid.uuid4().hex[:8].upper()}"

        pred_doc = {
            "prediction_id": prediction_id,
            "case_id": case_id,
            "image_id": image_id,
            "created_at": timestamp,
            "model_version": Config.DEFAULT_MODEL_VERSION,
            "cnn_result": {
                "predicted_class": cnn_result["predicted_class"],
                "confidence": cnn_result["confidence"],
                "probabilities": cnn_result["probabilities"],
                "entropy": cnn_result["entropy"],
                "uncertainty": cnn_result["uncertainty"]
            },
            "xgb_result": {
                "predicted_class": xgb_result["predicted_class"],
                "confidence": xgb_result["confidence"],
                "probabilities": xgb_result["probabilities"]
            },
            "hybrid_result": {
                "predicted_class": hybrid_result["predicted_class"],
                "confidence": hybrid_result["confidence"],
                "probabilities": hybrid_result["probabilities"],
                "models_agree": hybrid_result["models_agree"],
                "disagreement_level": hybrid_result["disagreement_level"],
                "weights_used": hybrid_result["weights_used"]
            },
            "gradcam_url": gradcam_url,
            "quality_report": quality_data,
            "ood_result": ood_result,
            "reliability_assessment": reliability_data
        }
        predictions_col().insert_one(pred_doc)

        if similarity_data:
            similar_cases_col().insert_one({
                "case_id": case_id,
                "image_id": image_id,
                "created_at": timestamp,
                "matches": similarity_data["top_matches"],
                "category_distribution": similarity_data["category_distribution"],
                "dominant_category": similarity_data["dominant_category"]
            })

        if counterfactual_data:
            counterfactual_results_col().insert_one({
                "case_id": case_id,
                "image_id": image_id,
                "created_at": timestamp,
                "stability_score": counterfactual_data["prediction_stability_score"],
                "stability_level": counterfactual_data["stability_level"],
                "transformations": counterfactual_data["transformations"]
            })

        # Check for model disagreement
        if not hybrid_result["models_agree"] or hybrid_result["disagreement_level"] in ["Moderate", "High"]:
            disagreements_col().insert_one({
                "case_id": case_id,
                "image_id": image_id,
                "created_at": timestamp,
                "cnn_predicted": cnn_result["predicted_class"],
                "xgb_predicted": xgb_result["predicted_class"],
                "hybrid_predicted": hybrid_result["predicted_class"],
                "disagreement_level": hybrid_result["disagreement_level"],
                "image_quality": quality_data["quality_category"],
                "ood_status": ood_result["status"],
                "status": "Pending Review",
                "resolved": False
            })

        # Update Case Record
        cases_col().update_one(
            {"case_id": case_id},
            {
                "$set": {
                    "status": "Analyzed",
                    "latest_prediction_id": prediction_id,
                    "predicted_class": hybrid_result["predicted_class"],
                    "confidence": hybrid_result["confidence"],
                    "reliability_status": reliability_data["system_status"],
                    "review_status": "Review Recommended" if not hybrid_result["models_agree"] or ood_result["status"] != "Familiar-looking input" else "Pending Review",
                    "updated_at": timestamp
                },
                "$push": {
                    "history": {
                        "action": "Complete Analysis Performed",
                        "timestamp": timestamp.isoformat(),
                        "user": user_email,
                        "details": f"Hybrid: {hybrid_result['predicted_class']} ({round(hybrid_result['confidence']*100, 1)}%), Reliability: {reliability_data['system_status']}"
                    }
                }
            }
        )

        log_audit("RUN_ANALYSIS", user_email, {"case_id": case_id, "prediction_id": prediction_id})

        return {
            "prediction_id": prediction_id,
            "case_id": case_id,
            "image_id": image_id,
            "cnn_result": pred_doc["cnn_result"],
            "xgb_result": pred_doc["xgb_result"],
            "hybrid_result": pred_doc["hybrid_result"],
            "gradcam_url": gradcam_url,
            "quality_report": quality_data,
            "ood_result": ood_result,
            "similar_cases": similarity_data,
            "counterfactuals": counterfactual_data,
            "reliability_assessment": reliability_data
        }
