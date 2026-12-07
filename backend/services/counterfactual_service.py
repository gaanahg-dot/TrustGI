import os
import uuid
import cv2
import numpy as np
from PIL import Image, ImageEnhance
from backend.config import Config
from backend.models.cnn_model import get_cnn_manager
from backend.models.glrlm import extract_glrlm_and_texture_features
from backend.models.xgboost_model import get_xgboost_manager
from backend.models.hybrid_model import get_hybrid_classifier

class CounterfactualService:
    @staticmethod
    def apply_transformations(pil_image):
        """Generates dictionary of controlled image transformations"""
        variants = {}

        # 1. Brightness +25%
        enhancer = ImageEnhance.Brightness(pil_image)
        variants["brightness_increase"] = {
            "name": "Increased Brightness (+25%)",
            "type": "Illumination",
            "image": enhancer.enhance(1.25)
        }

        # 2. Brightness -25%
        variants["brightness_decrease"] = {
            "name": "Decreased Brightness (-25%)",
            "type": "Illumination",
            "image": enhancer.enhance(0.75)
        }

        # 3. Contrast +35%
        c_enhancer = ImageEnhance.Contrast(pil_image)
        variants["contrast_increase"] = {
            "name": "Increased Contrast (+35%)",
            "type": "Contrast",
            "image": c_enhancer.enhance(1.35)
        }

        # 4. Contrast -35%
        variants["contrast_decrease"] = {
            "name": "Reduced Contrast (-35%)",
            "type": "Contrast",
            "image": c_enhancer.enhance(0.65)
        }

        # 5. Gaussian Blur (sigma ~ 2.0)
        img_np = np.array(pil_image.convert("RGB"))
        blurred = cv2.GaussianBlur(img_np, (7, 7), 2.0)
        variants["gaussian_blur"] = {
            "name": "Gaussian Blur (σ=2.0)",
            "type": "Sharpness",
            "image": Image.fromarray(blurred)
        }

        # 6. Gaussian Noise
        noise = np.random.normal(0, 15, img_np.shape).astype(np.float32)
        noisy = np.clip(img_np.astype(np.float32) + noise, 0, 255).astype(np.uint8)
        variants["gaussian_noise"] = {
            "name": "Sensor Noise (Gaussian)",
            "type": "Noise",
            "image": Image.fromarray(noisy)
        }

        # 7. Red / Hemoglobin illumination shift
        warm_np = img_np.copy().astype(np.float32)
        warm_np[:, :, 0] = np.clip(warm_np[:, :, 0] * 1.15, 0, 255) # boost red
        warm_np[:, :, 2] = np.clip(warm_np[:, :, 2] * 0.90, 0, 255) # slight decrease blue
        variants["hemoglobin_shift"] = {
            "name": "Vascular Color Shift (+Red)",
            "type": "Chromatic",
            "image": Image.fromarray(warm_np.astype(np.uint8))
        }

        return variants

    @classmethod
    def run_counterfactual_analysis(cls, pil_image, original_hybrid_prediction, case_id):
        cnn_manager = get_cnn_manager()
        xgb_manager = get_xgboost_manager()
        hybrid_classifier = get_hybrid_classifier()

        variants = cls.apply_transformations(pil_image)
        orig_class = original_hybrid_prediction["predicted_class"]
        orig_conf = original_hybrid_prediction["confidence"]

        storage_dir = os.path.join(Config.STORAGE_DIR, "uploads", case_id, "counterfactuals")
        os.makedirs(storage_dir, exist_ok=True)

        transformation_results = []
        matching_count = 0
        total_variants = len(variants)
        conf_diffs = []

        for key, var_data in variants.items():
            trans_img = var_data["image"]
            filename = f"cf_{key}_{uuid.uuid4().hex[:6]}.jpg"
            file_path = os.path.join(storage_dir, filename)
            trans_img.save(file_path, "JPEG", quality=90)
            rel_url = f"/uploads/{case_id}/counterfactuals/{filename}"

            # Run inference on transformed image
            cnn_res = cnn_manager.predict(trans_img)
            glrlm_feats = extract_glrlm_and_texture_features(np.array(trans_img.convert("RGB")))
            xgb_res = xgb_manager.predict(glrlm_feats)
            hybrid_res = hybrid_classifier.combine_predictions(cnn_res, xgb_res)

            trans_class = hybrid_res["predicted_class"]
            trans_conf = hybrid_res["confidence"]
            class_retained = (trans_class == orig_class)

            if class_retained:
                matching_count += 1

            conf_delta = round(trans_conf - orig_conf, 4)
            conf_diffs.append(abs(conf_delta))

            transformation_results.append({
                "transformation_key": key,
                "transformation_name": var_data["name"],
                "category_type": var_data["type"],
                "image_url": rel_url,
                "original_prediction": orig_class,
                "transformed_prediction": trans_class,
                "prediction_retained": class_retained,
                "original_confidence": round(orig_conf, 4),
                "transformed_confidence": round(trans_conf, 4),
                "confidence_delta": conf_delta
            })

        # Prediction Stability Score: 0 to 100%
        # Formula: (retained_ratio * 70%) + ((1.0 - mean_conf_drop) * 30%)
        retained_ratio = matching_count / total_variants
        avg_drop = float(np.mean(conf_diffs)) if conf_diffs else 0.0
        stability_score = round((retained_ratio * 70.0) + (max(0.0, 1.0 - avg_drop) * 30.0), 1)

        if stability_score >= 85:
            stability_level = "High"
            interpretation = "Model predictions exhibit high invariance to optical perturbations and noise."
        elif stability_score >= 60:
            stability_level = "Moderate"
            interpretation = "Model exhibits moderate sensitivity; slight confidence attenuation under contrast/blur transformations."
        else:
            stability_level = "Low"
            interpretation = "Model exhibits fragile predictions under controlled optical variations. High sensitivity detected."

        # Identify most sensitive transformation
        most_sensitive = max(transformation_results, key=lambda x: abs(x["confidence_delta"]))

        return {
            "prediction_stability_score": stability_score,
            "stability_level": stability_level,
            "interpretation": interpretation,
            "total_perturbations_tested": total_variants,
            "retained_predictions_count": matching_count,
            "most_sensitive_perturbation": most_sensitive["transformation_name"],
            "transformations": transformation_results
        }
