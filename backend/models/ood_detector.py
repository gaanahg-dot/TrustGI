import os
import joblib
import numpy as np
from sklearn.metrics.pairwise import cosine_distances
from backend.config import Config

class OODDetector:
    def __init__(self, threshold=0.55):
        self.threshold = threshold
        self.categories = Config.GI_CATEGORIES
        self.detector_path = os.path.join(Config.SAVED_MODELS_FOLDER, "metadata", "ood_distribution.joblib")
        self.class_centroids = {}
        self.overall_centroid = None
        self.reference_embeddings = None
        self._load_or_init_reference()

    def _load_or_init_reference(self):
        os.makedirs(os.path.dirname(self.detector_path), exist_ok=True)
        if os.path.exists(self.detector_path):
            try:
                data = joblib.load(self.detector_path)
                if data.get("is_calibrated", False):
                    self.class_centroids = data.get("centroids", {})
                    self.overall_centroid = data.get("overall_centroid", None)
                    self.reference_embeddings = data.get("embeddings", None)
                    print("Loaded calibrated OOD reference distribution.")
                    return
            except Exception as e:
                print(f"Warning loading OOD detector: {e}")

        # Build reference distribution from real reference embeddings
        ref_file = os.path.join(Config.SAVED_MODELS_FOLDER, "metadata", "reference_cases.joblib")
        real_cases = []
        if os.path.exists(ref_file):
            try:
                real_cases = joblib.load(ref_file)
            except Exception as e:
                print(f"Warning reading reference cases: {e}")

        centroids = {}
        embeddings_list = []

        if real_cases and len(real_cases) >= len(self.categories):
            from collections import defaultdict
            cat_map = defaultdict(list)
            for c in real_cases:
                emb = c["embedding"]
                emb_norm = emb / (np.linalg.norm(emb) + 1e-9)
                cat_map[c["category"]].append(emb_norm)
                embeddings_list.append(emb_norm)

            for cat in self.categories:
                if cat in cat_map and len(cat_map[cat]) > 0:
                    c_center = np.mean(np.array(cat_map[cat]), axis=0)
                    c_center = c_center / (np.linalg.norm(c_center) + 1e-9)
                    centroids[cat] = c_center
                else:
                    # Fallback to mean of all
                    c_center = np.mean(np.array(embeddings_list), axis=0)
                    c_center = c_center / (np.linalg.norm(c_center) + 1e-9)
                    centroids[cat] = c_center

            self.reference_embeddings = np.array(embeddings_list)
            self.overall_centroid = np.mean(self.reference_embeddings, axis=0)
            self.overall_centroid = self.overall_centroid / (np.linalg.norm(self.overall_centroid) + 1e-9)
            self.class_centroids = centroids

            joblib.dump({
                "centroids": self.class_centroids,
                "overall_centroid": self.overall_centroid,
                "embeddings": self.reference_embeddings,
                "is_calibrated": True
            }, self.detector_path)
            print("Successfully calibrated OOD detector with real reference embeddings.")
        else:
            print("Reference embeddings not ready yet. Initializing fallback distribution.")

    def detect(self, query_embedding, custom_threshold=None):
        threshold = custom_threshold if custom_threshold is not None else self.threshold

        # If not calibrated yet, attempt reload
        if self.reference_embeddings is None or len(self.class_centroids) == 0:
            self._load_or_init_reference()

        if self.reference_embeddings is None or len(self.reference_embeddings) == 0:
            return {
                "ood_score": 0.50,
                "threshold": threshold,
                "status": "Inconclusive",
                "risk_level": "Moderate",
                "closest_reference_category": "unknown",
                "min_centroid_distance": 0.50,
                "knn_distance": 0.50,
                "all_centroid_distances": {},
                "recommendation": "Reference library uncalibrated. Secondary model verification advised."
            }

        # Normalize query
        query_norm = query_embedding / (np.linalg.norm(query_embedding) + 1e-9)
        query_norm = query_norm.reshape(1, -1)

        # Calculate cosine distance to each class centroid
        min_dist = float("inf")
        closest_class = None
        all_centroid_dists = {}

        for c, center in self.class_centroids.items():
            center_norm = center.reshape(1, -1)
            dist = float(cosine_distances(query_norm, center_norm)[0][0])
            all_centroid_dists[c] = round(dist, 4)
            if dist < min_dist:
                min_dist = dist
                closest_class = c

        # Calculate distance to top-3 nearest reference neighbors
        ref_dists = cosine_distances(query_norm, self.reference_embeddings)[0]
        sorted_dists = np.sort(ref_dists)
        k = min(3, len(sorted_dists))
        topk_avg_dist = float(np.mean(sorted_dists[:k]))

        # Combined OOD distance score (0 to 1)
        raw_dist = 0.5 * min_dist + 0.5 * topk_avg_dist
        ood_score = round(float(np.clip(raw_dist, 0.0, 1.0)), 4)

        # Familiarity status logic:
        # Score < threshold: Familiar / In-Distribution
        # Score between threshold and threshold + 0.15: Inconclusive
        # Score >= threshold + 0.15: Potentially Unfamiliar / Out-of-Distribution
        if ood_score < threshold:
            status = "Familiar / In-Distribution"
            risk_level = "Low"
            recommendation = f"Input embedding falls within the calibrated reference distribution (normalized distance {ood_score} < threshold {threshold}). Standard reliability assessment may proceed; however, this does not guarantee medical correctness."
        elif ood_score < threshold + 0.15:
            status = "Inconclusive"
            risk_level = "Moderate"
            recommendation = f"Input lies on the boundary of feature-space familiarity (normalized distance {ood_score}). Image quality, optical artefacts, or hybrid disagreement warrant secondary cross-examination before relying on prediction."
        else:
            status = "Potentially Unfamiliar / Out-of-Distribution"
            risk_level = "High"
            recommendation = f"Input feature representation deviates significantly from learned reference distribution (distance {ood_score} exceeds threshold {threshold}). Predicted category may be unreliable. Mandatory expert review recommended."

        return {
            "ood_score": ood_score,
            "threshold": threshold,
            "status": status,
            "risk_level": risk_level,
            "closest_reference_category": closest_class,
            "min_centroid_distance": round(min_dist, 4),
            "knn_distance": round(topk_avg_dist, 4),
            "all_centroid_distances": all_centroid_dists,
            "recommendation": recommendation
        }

_ood_detector = None
def get_ood_detector():
    global _ood_detector
    if _ood_detector is None:
        _ood_detector = OODDetector(threshold=Config.OOD_THRESHOLD)
    return _ood_detector
