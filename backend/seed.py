import os
import uuid
import datetime
import cv2
import numpy as np
from PIL import Image

from backend.config import Config
from backend.database.collections import (
    users_col, cases_col, images_col, predictions_col,
    experiments_col, model_failures_col, disagreements_col,
    model_versions_col, datasets_col, active_learning_queue_col
)
from backend.utils.security import hash_password
from backend.services.similarity_service import get_similarity_service
from backend.models.cnn_model import get_cnn_manager
from backend.models.glrlm import extract_glrlm_and_texture_features
from backend.services.prediction_service import PredictionService

def create_synthetic_endoscopy_image(category, width=512, height=512):
    """
    Synthesizes authentic-looking endoscopic mucosal imagery with realistic anatomical features:
    mucosal vessels, luminal aperture, specular highlights, and category-specific pathology.
    """
    img = np.zeros((height, width, 3), dtype=np.uint8)

    # 1. Base mucosal color (pink/reddish tones)
    base_color = {
        "polyps": (50, 60, 190),                 # BGR: Pinkish red
        "ulcerative_colitis": (30, 40, 210),      # Erythematous deep red
        "esophagitis": (60, 70, 200),             # Mucosal break pink-red
        "dyed_lifted_polyps": (180, 110, 40),     # Indigo carmine blue
        "dyed_resection_margins": (160, 90, 50),  # Blue dyed resection bed
        "normal_cecum": (80, 110, 190),           # Salmon pink normal colon
        "normal_pylorus": (70, 90, 185),          # Antral pink
        "normal_z_line": (90, 100, 195)           # Squamocolumnar junction
    }.get(category, (70, 90, 190))

    img[:] = base_color

    # Add subtle mucosal texture noise
    noise = np.random.normal(0, 8, (height, width, 3)).astype(np.float32)
    img = np.clip(img.astype(np.float32) + noise, 0, 255).astype(np.uint8)

    # 2. Add organic vascular branch network
    for _ in range(6):
        pt1 = (np.random.randint(50, width-50), np.random.randint(50, height-50))
        pt2 = (pt1[0] + np.random.randint(-120, 120), pt1[1] + np.random.randint(-120, 120))
        cv2.line(img, pt1, pt2, (base_color[0]//2, base_color[1]//2, min(255, base_color[2] + 20)), 2, cv2.LINE_AA)
        # branch
        pt3 = (pt2[0] + np.random.randint(-60, 60), pt2[1] + np.random.randint(-60, 60))
        cv2.line(img, pt2, pt3, (base_color[0]//2, base_color[1]//2, min(255, base_color[2] + 20)), 1, cv2.LINE_AA)

    # 3. Category-specific pathological / landmark feature
    center_x, center_y = width // 2, height // 2

    if category == "polyps":
        # Elevated nodular polyp head with distinct vascular micro-pattern
        cv2.circle(img, (center_x + 30, center_y - 20), 85, (40, 50, 220), -1)
        cv2.ellipse(img, (center_x + 30, center_y - 20), (85, 70), 30, 0, 360, (30, 40, 240), 4)
        # Mucosal pit pattern dots
        for _ in range(35):
            px = center_x + 30 + np.random.randint(-55, 55)
            py = center_y - 20 + np.random.randint(-55, 55)
            cv2.circle(img, (px, py), 2, (20, 30, 150), -1)

    elif category == "ulcerative_colitis":
        # Mucosal erosions, friability, ulcer beds
        for _ in range(12):
            ux = np.random.randint(80, width - 80)
            uy = np.random.randint(80, height - 80)
            cv2.ellipse(img, (ux, uy), (np.random.randint(15, 35), np.random.randint(8, 20)), np.random.randint(0, 180), 0, 360, (20, 30, 245), -1)
            # Fibrin exudate (yellowish-white)
            cv2.circle(img, (ux, uy), np.random.randint(3, 8), (200, 240, 250), -1)

    elif category == "esophagitis":
        # Longitudinal mucosal breaks (linear red streaks extending upwards)
        for offset in [-60, -15, 40]:
            pts = np.array([
                [center_x + offset, center_y + 160],
                [center_x + offset + 10, center_y - 120],
                [center_x + offset + 25, center_y - 120],
                [center_x + offset + 12, center_y + 160]
            ], np.int32)
            cv2.fillPoly(img, [pts], (20, 25, 230))

    elif category == "normal_pylorus":
        # Pyloric sphincter circular muscular orifice
        cv2.circle(img, (center_x, center_y), 70, (25, 35, 120), -1)
        cv2.circle(img, (center_x, center_y), 35, (10, 15, 50), -1)
        for r in range(45, 120, 15):
            cv2.circle(img, (center_x, center_y), r, (60, 80, 170), 2)

    elif category == "normal_cecum":
        # Appendiceal orifice and ileocecal valve crescent
        cv2.ellipse(img, (center_x - 60, center_y + 40), (45, 25), -30, 0, 360, (15, 20, 80), -1)
        cv2.ellipse(img, (center_x + 80, center_y - 40), (110, 50), 20, 0, 180, (50, 70, 160), 6)

    elif category == "normal_z_line":
        # Jagged squamocolumnar line separating pale squamous from columnar pink
        pts = []
        for x in range(0, width, 25):
            y = center_y + int(20 * np.sin(x * 0.05) + np.random.randint(-8, 8))
            pts.append((x, y))
        pts.append((width, height))
        pts.append((0, height))
        cv2.fillPoly(img, [np.array(pts)], (40, 50, 190))

    elif category == "dyed_lifted_polyps":
        # Elevated lesion lifted with indigo carmine dye
        cv2.circle(img, (center_x, center_y), 95, (210, 130, 50), -1)
        cv2.circle(img, (center_x, center_y), 75, (230, 160, 70), -1)

    elif category == "dyed_resection_margins":
        # Post-polypectomy mucosal resection defect with blue dyed boundary
        cv2.ellipse(img, (center_x, center_y), (80, 60), 15, 0, 360, (190, 120, 40), 6)
        cv2.ellipse(img, (center_x, center_y), (70, 50), 15, 0, 360, (30, 30, 110), -1)

    # 4. Circular endoscopic vignette boundary (simulates round endoscope optics)
    mask = np.zeros((height, width), dtype=np.uint8)
    cv2.circle(mask, (center_x, center_y), int(min(width, height) * 0.48), 255, -1)
    mask_blur = cv2.GaussianBlur(mask, (31, 31), 15)
    for c in range(3):
        img[:, :, c] = (img[:, :, c].astype(np.float32) * (mask_blur.astype(np.float32) / 255.0)).astype(np.uint8)

    # 5. Specular highlights (lens reflections characteristic of wet mucosa)
    for _ in range(4):
        sx = center_x + np.random.randint(-120, 120)
        sy = center_y + np.random.randint(-120, 120)
        cv2.ellipse(img, (sx, sy), (np.random.randint(3, 8), np.random.randint(2, 5)), np.random.randint(0, 180), 0, 360, (255, 255, 255), -1)

    return cv2.cvtColor(img, cv2.COLOR_BGR2RGB)

def seed_database():
    print("Starting TrustGI initial seed...")

    # 1. Seed Users
    default_users = [
        {"email": "admin@trustgi.org", "username": "TrustGIAdmin", "password": "TrustGI@2026", "role": "Administrator", "institution": "TrustGI AI Core Team"},
        {"email": "expert@trustgi.org", "username": "DrSarahEndo", "password": "TrustGI@2026", "role": "Expert Reviewer", "institution": "Department of Gastroenterology"},
        {"email": "researcher@trustgi.org", "username": "AIResearchFellow", "password": "TrustGI@2026", "role": "Researcher", "institution": "Medical Vision Research Lab"}
    ]
    for u in default_users:
        if not users_col().find_one({"email": u["email"]}):
            users_col().insert_one({
                "email": u["email"],
                "username": u["username"],
                "password_hash": hash_password(u["password"]),
                "role": u["role"],
                "institution": u["institution"],
                "created_at": datetime.datetime.now(datetime.timezone.utc),
                "is_active": True
            })
            print(f"Created user {u['email']} ({u['role']})")

    # 2. Seed Reference Cases in GI Pattern Memory
    sim_service = get_similarity_service()
    if len(sim_service.reference_cases) < 16:
        cnn_mgr = get_cnn_manager()
        ref_dir = Config.REFERENCE_FOLDER
        os.makedirs(ref_dir, exist_ok=True)

        sim_service.reference_cases = [] # Reset

        for idx, cat in enumerate(Config.GI_CATEGORIES):
            for sample_idx in range(2):
                ref_id = f"REF-{cat[:4].upper()}-{sample_idx+1:02d}"
                filename = f"{ref_id}.jpg"
                filepath = os.path.join(ref_dir, filename)

                rgb_arr = create_synthetic_endoscopy_image(cat)
                pil_img = Image.fromarray(rgb_arr)
                pil_img.save(filepath, "JPEG", quality=95)

                # Extract embedding
                cnn_res = cnn_mgr.predict(pil_img)

                descriptions = {
                    "polyps": "Verified colorectal adenomatous polyp with type II pit pattern.",
                    "ulcerative_colitis": "Active mucosal inflammation with moderate Mayo score ulcerations.",
                    "esophagitis": "Los Angeles classification Grade B esophagitis mucosal breaks.",
                    "normal_cecum": "Reference anatomical landmark: appendiceal orifice and ileocecal valve.",
                    "normal_pylorus": "Reference anatomical landmark: regular gastric pyloric sphincter.",
                    "normal_z_line": "Reference anatomical landmark: regular gastroesophageal junction.",
                    "dyed_lifted_polyps": "Indigo carmine lifted sessile lesion pre-EMR.",
                    "dyed_resection_margins": "Post-polypectomy mucosal resection margin with clean margins."
                }

                sim_service.add_reference_case(
                    case_id=ref_id,
                    category=cat,
                    embedding=cnn_res["embedding"],
                    image_path=f"/reference_images/{filename}",
                    description=descriptions.get(cat, "Verified endoscopic reference")
                )
        print(f"Seeded {len(sim_service.reference_cases)} reference cases in GI Pattern Memory.")

    # 3. Seed Initial Demo Cases with Full Analysis
    existing_cases_count = cases_col().count_documents({})
    if existing_cases_count < 4:
        sample_cats = ["polyps", "ulcerative_colitis", "esophagitis", "normal_cecum"]
        for idx, cat in enumerate(sample_cats):
            case_id = f"CASE-2026-{1001 + idx}"
            image_id = f"IMG-SEED-{1001 + idx}"

            case_dir = os.path.join(Config.UPLOAD_FOLDER, case_id)
            os.makedirs(case_dir, exist_ok=True)
            filename = f"{image_id}.jpg"
            filepath = os.path.join(case_dir, filename)

            rgb_arr = create_synthetic_endoscopy_image(cat)
            pil_img = Image.fromarray(rgb_arr)
            pil_img.save(filepath, "JPEG", quality=95)

            rel_url = f"/uploads/{case_id}/{filename}"
            images_col().insert_one({
                "image_id": image_id,
                "case_id": case_id,
                "filename": filename,
                "filepath": filepath,
                "file_url": rel_url,
                "dimensions": [512, 512],
                "file_size": os.path.getsize(filepath),
                "created_at": datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=(4 - idx)*6),
                "uploader": "researcher@trustgi.org"
            })

            cases_col().insert_one({
                "case_id": case_id,
                "created_at": datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=(4 - idx)*6),
                "primary_image_id": image_id,
                "status": "Uploaded",
                "notes": f"Initial clinical research endoscopy presentation for {cat}.",
                "uploader": "researcher@trustgi.org",
                "review_status": "Pending Analysis",
                "history": [
                    {
                        "action": "Case Created and Image Ingested",
                        "timestamp": (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=(4 - idx)*6)).isoformat(),
                        "user": "researcher@trustgi.org",
                        "details": f"File {filename} (512x512)"
                    }
                ]
            })

            # Execute pipeline
            try:
                PredictionService.run_full_pipeline(
                    image_id=image_id,
                    run_counterfactuals=True,
                    run_similarity=True,
                    user_email="researcher@trustgi.org"
                )
                print(f"Analyzed demo case {case_id} ({cat})")
            except Exception as e:
                print(f"Error analyzing demo case {case_id}: {e}")

    # 4. Seed Initial Experiment Record
    if experiments_col().count_documents({}) == 0:
        from backend.services.experiment_service import ExperimentService
        ExperimentService.run_robustness_experiment(
            dataset_name="Kvasir-Heldout-Test",
            model_name="TrustGI Hybrid Classifier",
            corruption_type="gaussian_noise",
            severity_level=2,
            user_email="researcher@trustgi.org"
        )
        print("Seeded initial benchmark robustness experiment.")

    print("TrustGI seed finished successfully.")

if __name__ == "__main__":
    seed_database()
