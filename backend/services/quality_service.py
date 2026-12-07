import cv2
import numpy as np

class ImageQualityAssessmentService:
    @staticmethod
    def assess_quality(pil_image):
        """
        Calculates Blur, Brightness, Contrast, Noise, and Resolution metrics.
        Returns individual scores and overall quality category.
        """
        img_np = np.array(pil_image.convert("RGB"))
        gray = cv2.cvtColor(img_np, cv2.COLOR_RGB2GRAY)
        h, w = gray.shape

        # 1. Blur estimation via Laplacian variance
        laplacian_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        # Scale 0 to 100 (where > 150 is very sharp)
        blur_score = min(round((laplacian_var / 200.0) * 100, 1), 100.0)
        is_blurry = laplacian_var < 75.0

        # 2. Brightness evaluation
        mean_brightness = float(np.mean(gray))
        # Ideal brightness for endoscopy is typically 80 to 170
        if 85 <= mean_brightness <= 165:
            brightness_score = 95.0
            brightness_status = "Optimal"
        elif mean_brightness < 85:
            brightness_score = max(round((mean_brightness / 85.0) * 90, 1), 10.0)
            brightness_status = "Underexposed / Dark"
        else:
            brightness_score = max(round(((255.0 - mean_brightness) / 90.0) * 90, 1), 10.0)
            brightness_status = "Overexposed / High Specularity"

        # 3. Contrast evaluation (Standard deviation / RMS contrast)
        contrast_rms = float(np.std(gray))
        # Scale 0 to 100 (ideal std ~ 45-75)
        contrast_score = min(round((contrast_rms / 65.0) * 100, 1), 100.0)

        # 4. High-frequency noise estimation
        # Difference between original and median-filtered image
        median = cv2.medianBlur(gray, 3)
        noise_residual = np.abs(gray.astype(np.float32) - median.astype(np.float32))
        noise_level = float(np.mean(noise_residual))
        # Lower noise level is better
        noise_score = max(round(100.0 - (noise_level * 10.0), 1), 10.0)

        # 5. Resolution assessment
        total_pixels = h * w
        megapixels = round(total_pixels / 1_000_000, 2)
        if total_pixels >= 512 * 512:
            resolution_score = 100.0
            res_status = "High Resolution"
        elif total_pixels >= 256 * 256:
            resolution_score = 80.0
            res_status = "Standard Resolution"
        else:
            resolution_score = 45.0
            res_status = "Low Resolution"

        # Overall weighted quality score
        overall_score = round(
            0.30 * blur_score +
            0.25 * brightness_score +
            0.20 * contrast_score +
            0.15 * noise_score +
            0.10 * resolution_score,
            1
        )

        if overall_score >= 85:
            quality_category = "Excellent"
            clinical_impact = "Optimal mucosal visibility. Highly suitable for automated analysis."
        elif overall_score >= 70:
            quality_category = "Good"
            clinical_impact = "Satisfactory mucosal clarity with minor optical artifacts."
        elif overall_score >= 55:
            quality_category = "Acceptable"
            clinical_impact = "Borderline mucosal definition; minor blur or specularity present."
        elif overall_score >= 40:
            quality_category = "Poor"
            clinical_impact = "Substantial blur, uneven illumination, or low contrast. Interpretation caution advised."
        else:
            quality_category = "Suboptimal"
            clinical_impact = "Severe optical degradation. Algorithm may produce unreliable feature extractions."

        return {
            "overall_score": overall_score,
            "quality_category": quality_category,
            "clinical_impact": clinical_impact,
            "metrics": {
                "blur": {
                    "score": blur_score,
                    "raw_laplacian_var": round(laplacian_var, 2),
                    "is_blurry": is_blurry
                },
                "brightness": {
                    "score": brightness_score,
                    "mean_intensity": round(mean_brightness, 2),
                    "status": brightness_status
                },
                "contrast": {
                    "score": contrast_score,
                    "rms_contrast": round(contrast_rms, 2)
                },
                "noise": {
                    "score": noise_score,
                    "noise_level": round(noise_level, 2)
                },
                "resolution": {
                    "score": resolution_score,
                    "dimensions": f"{w}x{h}",
                    "megapixels": megapixels,
                    "status": res_status
                }
            }
        }
