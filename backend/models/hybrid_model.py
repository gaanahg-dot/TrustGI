import numpy as np
from scipy.spatial.distance import jensenshannon
from backend.config import Config

class HybridClassifier:
    def __init__(self, cnn_weight=0.65, xgb_weight=0.35):
        self.cnn_weight = cnn_weight
        self.xgb_weight = xgb_weight
        self.categories = Config.GI_CATEGORIES

    def combine_predictions(self, cnn_result, xgb_result, quality_score=1.0):
        """
        Dynamically combines CNN deep features with GLRLM+XGBoost texture features.
        Adjusts weights dynamically based on image sharpness / texture quality:
        - Higher blur reduces texture weight slightly and shifts more weight to CNN spatial context.
        """
        cnn_probs = np.array([cnn_result["probabilities"][c] for c in self.categories])
        xgb_probs = np.array([xgb_result["probabilities"][c] for c in self.categories])

        # Adaptive weight calibration
        # If quality is poor (e.g. blurry), GLRLM texture has higher noise -> attenuate xgb weight
        adaptive_xgb_weight = self.xgb_weight * min(max(quality_score, 0.4), 1.0)
        adaptive_cnn_weight = 1.0 - adaptive_xgb_weight

        hybrid_probs = (adaptive_cnn_weight * cnn_probs) + (adaptive_xgb_weight * xgb_probs)
        # Normalize
        hybrid_probs = hybrid_probs / (np.sum(hybrid_probs) + 1e-9)

        top_idx = int(np.argmax(hybrid_probs))
        predicted_class = self.categories[top_idx]
        confidence = float(hybrid_probs[top_idx])

        # Disagreement investigation
        cnn_pred = cnn_result["predicted_class"]
        xgb_pred = xgb_result["predicted_class"]
        models_agree = (cnn_pred == xgb_pred)

        # Jensen-Shannon divergence between CNN and XGBoost distributions
        js_div = float(jensenshannon(cnn_probs, xgb_probs))

        disagreement_level = "None"
        if not models_agree:
            if js_div > 0.4:
                disagreement_level = "High"
            else:
                disagreement_level = "Moderate"
        elif js_div > 0.3:
            disagreement_level = "Low"

        prob_dict = {self.categories[i]: float(hybrid_probs[i]) for i in range(len(self.categories))}

        return {
            "predicted_class": predicted_class,
            "confidence": confidence,
            "probabilities": prob_dict,
            "models_agree": models_agree,
            "disagreement_level": disagreement_level,
            "js_divergence": js_div,
            "weights_used": {
                "cnn": float(adaptive_cnn_weight),
                "xgboost": float(adaptive_xgb_weight)
            }
        }

_hybrid_classifier = None
def get_hybrid_classifier():
    global _hybrid_classifier
    if _hybrid_classifier is None:
        _hybrid_classifier = HybridClassifier()
    return _hybrid_classifier
