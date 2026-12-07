# TrustGI
### An Intelligent Gastrointestinal Image Analysis and Continuous Learning Framework

TrustGI is an AI-assisted gastrointestinal endoscopic image analysis and research framework designed to explore reliable image classification, explainable AI, blind-spot detection, case-based reasoning and continuous model improvement.

The framework integrates deep learning, texture-based machine learning, reliability assessment and expert feedback to support research-oriented gastrointestinal image analysis.

## Project Overview

Traditional image classification systems primarily focus on predicting image categories. However, reliable AI-assisted image analysis also requires understanding model uncertainty, detecting unfamiliar inputs, explaining predictions and identifying cases that require expert review.

TrustGI addresses these challenges through a hybrid AI architecture combining CNN-based deep features, GLRLM texture features and XGBoost classification.

It also incorporates explainability, similar-case retrieval, model disagreement analysis, OOD detection and expert-assisted continuous learning.

## Key Features

### 1. Hybrid Image Classification
- CNN-based feature extraction using ResNet50.
- GLRLM-based texture feature extraction.
- XGBoost-based texture classification.
- Hybrid prediction framework combining multiple model outputs.
- Multi-class gastrointestinal image classification.

### 2. Explainable Artificial Intelligence
- Grad-CAM visualization.
- Original image and heatmap comparison.
- Prediction explanation support.

### 3. Reliability and Blind-Spot Detection
- Uncertainty assessment.
- Out-of-distribution detection.
- Potential blind-spot identification.
- Model disagreement investigation.
- Image quality assessment.

### 4. GI Pattern Memory
- FAISS-based similar-case retrieval.
- Similar reference image identification.
- Feature-based case comparison.
- Case-based reasoning support.

### 5. Counterfactual Analysis
- Counterfactual image analysis.
- Prediction stability investigation.
- Model sensitivity analysis.

### 6. Experiment and Model Evaluation
- Robustness testing.
- Model comparison.
- Failure analysis.
- Model performance evaluation.
- Model drift monitoring.
- Model version tracking.

### 7. Expert Review and Continuous Learning
- Expert review workflow.
- Prediction confirmation and correction.
- Evidence-supported adjudication.
- Verified annotation management.
- Active learning support.
- Controlled model retraining.

### 8. Dataset Management
- Dataset overview.
- Image quality analysis.
- Data integrity checks.
- Duplicate and missing-label detection.
- Dataset governance.

### 9. Role-Based Authentication
- Administrator dashboard.
- Expert Reviewer dashboard.
- Researcher dashboard.
- Role-based access control.
- Secure password hashing.
- User management.

### 10. Automated Reporting
- Professional PDF research reports.
- Multi-model prediction comparison.
- Reliability assessment.
- Expert review and verification information.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend | Python, Flask |
| Database | MongoDB |
| Deep Learning | PyTorch |
| CNN Architecture | ResNet50 |
| Texture Features | GLRLM |
| Machine Learning | XGBoost |
| Similarity Search | FAISS |
| Explainable AI | Grad-CAM |
| Authentication | JWT / bcrypt |

## System Architecture

TrustGI follows a modular architecture:

1. Frontend Layer – Provides image upload, dashboards, analysis visualization and research interfaces.
2. Backend Layer – Handles authentication, image processing, classification requests and application APIs.
3. AI/ML Layer – Performs CNN feature extraction, GLRLM analysis, XGBoost classification and hybrid prediction.
4. Reliability Layer – Supports uncertainty analysis, OOD detection, model disagreement and blind-spot investigation.
5. Case-Based Reasoning Layer – Retrieves similar reference cases using FAISS.
6. Expert Review Layer – Supports expert verification, adjudication and approved annotation management.
7. Database Layer – Stores user information, cases, predictions, reviews and audit records.

## Dataset

TrustGI is designed to work with gastrointestinal endoscopic image datasets, including:

- Kvasir-V2
- HyperKvasir

The classification framework targets eight gastrointestinal image categories.

Dataset access, licensing and usage conditions should be checked before redistribution.

## Installation and Setup

### Prerequisites

- Python 3.10+
- Node.js and npm
- MongoDB
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/TrustGI.git
cd TrustGI
```

### 2. Backend Setup

```bash
cd backend
python -m venv venv
```

Activate the virtual environment.

Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the required backend environment variables using the provided `.env.example` template.

Start the Flask backend using the project's configured entry point.

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

### 4. Database Configuration

Configure MongoDB using your local or hosted MongoDB instance.

Provide the database connection string through environment variables.

Never commit database credentials or secret keys to GitHub.

## Project Structure

```text
TrustGI/
│
├── backend/
│   ├── routes/
│   ├── services/
│   ├── models/
│   ├── scripts/
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   └── services/
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
├── .env.example
└── README.md
```

*The structure above is illustrative. Refer to the actual repository for the complete project structure.*

## Research and Intended Use

TrustGI is an experimental academic research prototype intended for gastrointestinal endoscopic image analysis and AI system evaluation.

It has not been clinically validated and is not intended to provide independent medical diagnoses, treatment recommendations or replace qualified medical professionals.

All predictions and analysis outputs should be interpreted within the context of appropriate expert review.

## Future Scope

- Improved model calibration.
- Advanced uncertainty estimation.
- Enhanced OOD detection.
- Larger expert-verified datasets.
- Improved active learning strategies.
- Further model robustness evaluation.
- Extended research validation.

## Academic Project

**Project:** TrustGI

**Domain:** Artificial Intelligence, Machine Learning and Medical Image Analysis

**Institution:** GSSSIETW, Mysuru

**Project Type:** Academic Mini Project

---

Developed as an academic research project exploring reliable and explainable AI-assisted gastrointestinal image analysis.