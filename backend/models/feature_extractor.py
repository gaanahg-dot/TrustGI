import numpy as np
from PIL import Image
from backend.models.cnn_model import get_cnn_manager
from backend.models.glrlm import extract_glrlm_and_texture_features

class FeatureExtractor:
    def __init__(self):
        self.cnn_manager = get_cnn_manager()

    def extract_all(self, pil_image):
        """
        Extracts both CNN spatial embedding and GLRLM texture features from an image.
        Returns:
            cnn_emb: 1D np.ndarray (2048-dim)
            glrlm_feats: 1D np.ndarray (57-dim)
        """
        # CNN inference
        cnn_res = self.cnn_manager.predict(pil_image)
        cnn_emb = cnn_res["embedding"]

        # Texture inference
        img_np = np.array(pil_image.convert("RGB"))
        glrlm_feats = extract_glrlm_and_texture_features(img_np)

        return {
            "cnn_embedding": cnn_emb,
            "glrlm_features": glrlm_feats,
            "cnn_prediction": cnn_res
        }

_extractor = None
def get_feature_extractor():
    global _extractor
    if _extractor is None:
        _extractor = FeatureExtractor()
    return _extractor
