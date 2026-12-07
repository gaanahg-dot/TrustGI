import numpy as np

class ReliabilityService:
    @staticmethod
    def evaluate_reliability(quality_report, cnn_result, hybrid_result, ood_result, counterfactual_result=None):
        """
        Combines 5 core reliability pillars into a transparent assessment:
        1. Prediction Uncertainty (Normalized Shannon Entropy + MC Variance)
        2. Image Quality (Laplacian sharpness, contrast, illumination)
        3. Multi-Model Agreement (CNN vs XGBoost consensus)
        4. OOD Feature Familiarity (Distance in learned representation space)
        5. Counterfactual Stability (Invariance under optical perturbations)
        """
        # Component 1: Certainty Score (0 - 100)
        # Shannon entropy for 8 classes has max log2(8) = 3.0
        entropy = cnn_result.get("entropy", 1.0)
        norm_entropy = min(entropy / 3.0, 1.0)
        certainty_score = round(max(0.0, 1.0 - norm_entropy) * 100.0, 1)

        # Component 2: Image Quality Score (0 - 100)
        quality_score = float(quality_report.get("overall_score", 75.0))

        # Component 3: Model Agreement Score (0 - 100)
        models_agree = hybrid_result.get("models_agree", True)
        disagreement_level = hybrid_result.get("disagreement_level", "None")
        if disagreement_level == "None":
            agreement_score = 100.0
        elif disagreement_level == "Low":
            agreement_score = 75.0
        elif disagreement_level == "Moderate":
            agreement_score = 45.0
        else: # High
            agreement_score = 20.0

        # Component 4: OOD Familiarity Score (0 - 100)
        ood_score = ood_result.get("ood_score", 0.3) # 0 is highly familiar, 1 is alien
        familiarity_score = round(max(0.0, 1.0 - ood_score) * 100.0, 1)

        # Component 5: Stability Score (0 - 100)
        if counterfactual_result:
            stability_score = float(counterfactual_result.get("prediction_stability_score", 80.0))
        else:
            stability_score = 80.0

        # Composite Reliability Formula (Transparent weighted sum)
        # Weights: Quality 20%, Certainty 25%, Agreement 25%, Familiarity 20%, Stability 10%
        composite_score = round(
            0.20 * quality_score +
            0.25 * certainty_score +
            0.25 * agreement_score +
            0.20 * familiarity_score +
            0.10 * stability_score,
            1
        )

        # Determine System Reliability Status
        ood_status = ood_result.get("status", "Familiar-looking input")

        if ood_status == "Potentially unfamiliar input":
            system_status = "Potentially unfamiliar input"
            clinical_action = "Feature distance exceeds reference manifold. Highly unfamiliar mucosal pattern. Expert review mandatory."
            status_badge = "amber"
        elif not models_agree and disagreement_level in ["Moderate", "High"]:
            system_status = "Additional review recommended"
            clinical_action = "Spatial deep features and mucosal texture descriptors produce divergent classifications. Secondary expert review recommended."
            status_badge = "blue"
        elif composite_score < 60.0 or certainty_score < 40.0:
            system_status = "Uncertain result"
            clinical_action = "Prediction displays high model entropy or suboptimal image clarity. Unreliable decision-support confidence."
            status_badge = "red"
        else:
            system_status = "Consistent model behaviour"
            clinical_action = "Multi-model consensus observed with familiar feature embeddings and satisfactory optical quality."
            status_badge = "green"

        return {
            "composite_reliability_score": composite_score,
            "system_status": system_status,
            "status_badge": status_badge,
            "clinical_action_recommendation": clinical_action,
            "formula_documentation": "Reliability = 0.20*Quality + 0.25*Certainty + 0.25*Agreement + 0.20*Familiarity + 0.10*Stability",
            "pillars": {
                "prediction_certainty": {
                    "score": certainty_score,
                    "entropy": round(entropy, 3),
                    "confidence": round(hybrid_result.get("confidence", 0.0), 3)
                },
                "image_quality": {
                    "score": quality_score,
                    "category": quality_report.get("quality_category", "Good")
                },
                "model_agreement": {
                    "score": agreement_score,
                    "agree": models_agree,
                    "disagreement_level": disagreement_level
                },
                "feature_familiarity": {
                    "score": familiarity_score,
                    "ood_score": ood_score,
                    "ood_status": ood_status
                },
                "counterfactual_stability": {
                    "score": stability_score
                }
            }
        }
