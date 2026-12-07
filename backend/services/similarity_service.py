import os
import joblib
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from backend.config import Config

class SimilarityService:
    _instance = None

    def __init__(self):
        self.reference_file = os.path.join(Config.SAVED_MODELS_FOLDER, "metadata", "reference_cases.joblib")
        self.reference_cases = []
        self._load_or_initialize_library()

    def _load_or_initialize_library(self):
        os.makedirs(os.path.dirname(self.reference_file), exist_ok=True)
        if os.path.exists(self.reference_file):
            try:
                self.reference_cases = joblib.load(self.reference_file)
                print(f"Loaded {len(self.reference_cases)} reference cases for GI Pattern Memory.")
                return
            except Exception as e:
                print(f"Warning loading reference cases: {e}")

        # Initialize initial reference cases (will also generate reference images via seed generator)
        self.reference_cases = []
        # Save placeholder for now; seed script will populate with realistic embeddings and image files
        self.save()

    def save(self):
        joblib.dump(self.reference_cases, self.reference_file)

    def add_reference_case(self, case_id, category, embedding, image_path, description="Verified endoscopic reference"):
        self.reference_cases.append({
            "case_id": case_id,
            "category": category,
            "embedding": embedding,
            "image_path": image_path,
            "description": description
        })
        self.save()

    def search_similar(self, query_embedding, query_predicted_class=None, top_k=6):
        if not self.reference_cases:
            return {
                "top_matches": [],
                "category_distribution": {},
                "dominant_category": "None",
                "consensus_agreement": False
            }

        ref_embeddings = np.array([case["embedding"] for case in self.reference_cases])
        query_norm = query_embedding.reshape(1, -1)

        sims = cosine_similarity(query_norm, ref_embeddings)[0]
        sorted_indices = np.argsort(sims)[::-1][:min(top_k, len(self.reference_cases))]

        matches = []
        category_counts = {}
        for idx in sorted_indices:
            ref = self.reference_cases[idx]
            sim_score = float(sims[idx])
            sim_pct = round(max(0.0, sim_score) * 100.0, 1)

            ref_cat = ref["category"]
            category_counts[ref_cat] = category_counts.get(ref_cat, 0) + 1

            matches.append({
                "case_id": ref["case_id"],
                "category": ref_cat,
                "category_display": Config.CATEGORY_DISPLAY_NAMES.get(ref_cat, ref_cat),
                "similarity_score": sim_pct,
                "image_path": ref["image_path"],
                "description": ref.get("description", "Endoscopic reference case"),
                "agrees_with_prediction": (ref_cat == query_predicted_class) if query_predicted_class else None
            })

        total_retrieved = len(matches)
        distribution = {k: round((v / total_retrieved) * 100, 1) for k, v in category_counts.items()}
        dominant_cat = max(category_counts.items(), key=lambda x: x[1])[0] if category_counts else None
        consensus_agreement = (dominant_cat == query_predicted_class) if (dominant_cat and query_predicted_class) else False

        return {
            "top_matches": matches,
            "category_distribution": distribution,
            "dominant_category": dominant_cat,
            "consensus_agreement": consensus_agreement
        }

_similarity_service = None
def get_similarity_service():
    global _similarity_service
    if _similarity_service is None:
        _similarity_service = SimilarityService()
    return _similarity_service
