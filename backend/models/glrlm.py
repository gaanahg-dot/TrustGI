import numpy as np
import cv2

def compute_glrlm_matrix(gray_img, num_levels=16, angle=0):
    """
    Computes Gray-Level Run-Length Matrix for a quantized image at a specified angle.
    angles: 0 (horizontal), 45 (diagonal up-right), 90 (vertical), 135 (diagonal down-right)
    """
    # Quantize grayscale image to num_levels (0 to num_levels - 1)
    quantized = np.floor((gray_img.astype(np.float32) / 256.0) * num_levels).astype(np.int32)
    quantized = np.clip(quantized, 0, num_levels - 1)

    h, w = quantized.shape
    max_run_length = max(h, w)
    glrlm = np.zeros((num_levels, max_run_length + 1), dtype=np.float32)

    if angle == 0:
        for r in range(h):
            row = quantized[r, :]
            c = 0
            while c < w:
                val = row[c]
                run = 1
                while c + 1 < w and row[c + 1] == val:
                    run += 1
                    c += 1
                glrlm[val, run] += 1
                c += 1
    elif angle == 90:
        for c in range(w):
            col = quantized[:, c]
            r = 0
            while r < h:
                val = col[r]
                run = 1
                while r + 1 < h and col[r + 1] == val:
                    run += 1
                    r += 1
                glrlm[val, run] += 1
                r += 1
    elif angle == 45:
        # Diagonals
        for d in range(-(h - 1), w):
            diag = np.diagonal(quantized, offset=d)
            idx = 0
            while idx < len(diag):
                val = diag[idx]
                run = 1
                while idx + 1 < len(diag) and diag[idx + 1] == val:
                    run += 1
                    idx += 1
                glrlm[val, run] += 1
                idx += 1
    elif angle == 135:
        # Anti-diagonals
        flipped = np.fliplr(quantized)
        for d in range(-(h - 1), w):
            diag = np.diagonal(flipped, offset=d)
            idx = 0
            while idx < len(diag):
                val = diag[idx]
                run = 1
                while idx + 1 < len(diag) and diag[idx + 1] == val:
                    run += 1
                    idx += 1
                glrlm[val, run] += 1
                idx += 1

    return glrlm

def extract_glrlm_features_from_matrix(glrlm):
    """
    Calculates 11 standard GLRLM texture features from the run-length matrix:
    SRE, LRE, GLN, RLN, RP, LGRE, HGRE, SRLGE, SRHGE, LRLGE, LRHGE
    """
    eps = 1e-7
    # glrlm shape: (num_levels, max_run_len + 1)
    # Ignore length 0
    p = glrlm[:, 1:]
    num_levels, max_len = p.shape
    n_p = np.sum(p) + eps

    i_indices = np.arange(1, num_levels + 1).reshape(-1, 1)  # gray levels
    j_indices = np.arange(1, max_len + 1).reshape(1, -1)     # run lengths

    # 1. Short Run Emphasis (SRE)
    sre = np.sum(p / (j_indices ** 2)) / n_p

    # 2. Long Run Emphasis (LRE)
    lre = np.sum(p * (j_indices ** 2)) / n_p

    # 3. Gray Level Non-Uniformity (GLN)
    gln = np.sum(np.sum(p, axis=1) ** 2) / n_p

    # 4. Run Length Non-Uniformity (RLN)
    rln = np.sum(np.sum(p, axis=0) ** 2) / n_p

    # 5. Run Percentage (RP)
    total_pixels = np.sum(p * j_indices) + eps
    rp = n_p / total_pixels

    # 6. Low Gray-Level Run Emphasis (LGRE)
    lgre = np.sum(p / (i_indices ** 2)) / n_p

    # 7. High Gray-Level Run Emphasis (HGRE)
    hgre = np.sum(p * (i_indices ** 2)) / n_p

    # 8. Short Run Low Gray-Level Emphasis (SRLGE)
    srlge = np.sum(p / ((i_indices ** 2) * (j_indices ** 2))) / n_p

    # 9. Short Run High Gray-Level Emphasis (SRHGE)
    srhge = np.sum(p * (i_indices ** 2) / (j_indices ** 2)) / n_p

    # 10. Long Run Low Gray-Level Emphasis (LRLGE)
    lrlge = np.sum(p * (j_indices ** 2) / (i_indices ** 2)) / n_p

    # 11. Long Run High Gray-Level Emphasis (LRHGE)
    lrhge = np.sum(p * (i_indices ** 2) * (j_indices ** 2)) / n_p

    return [
        float(sre), float(lre), float(gln), float(rln), float(rp),
        float(lgre), float(hgre), float(srlge), float(srhge), float(lrlge), float(lrhge)
    ]

def extract_glrlm_and_texture_features(image_rgb):
    """
    Extracts complete GLRLM multi-angle texture features plus mucosal color moments.
    Returns 1D numpy array.
    """
    # Resize image for fast reproducible extraction
    resized = cv2.resize(image_rgb, (128, 128))
    gray = cv2.cvtColor(resized, cv2.COLOR_RGB2GRAY)

    angles = [0, 45, 90, 135]
    all_features = []

    for angle in angles:
        matrix = compute_glrlm_matrix(gray, num_levels=16, angle=angle)
        feats = extract_glrlm_features_from_matrix(matrix)
        all_features.extend(feats)

    # Color moments (mean, std, skew for R, G, B channels and HSV saturation/value)
    hsv = cv2.cvtColor(resized, cv2.COLOR_RGB2HSV)
    for channel in range(3):
        c_vals = resized[:, :, channel].astype(np.float32)
        mean_val = np.mean(c_vals)
        std_val = np.std(c_vals)
        skew_val = np.mean(((c_vals - mean_val) / (std_val + 1e-7)) ** 3)
        all_features.extend([float(mean_val), float(std_val), float(skew_val)])

    s_vals = hsv[:, :, 1].astype(np.float32)
    v_vals = hsv[:, :, 2].astype(np.float32)
    all_features.extend([float(np.mean(s_vals)), float(np.std(s_vals)), float(np.mean(v_vals)), float(np.std(v_vals))])

    return np.array(all_features, dtype=np.float32)
