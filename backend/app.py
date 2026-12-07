import os
from flask import Flask, send_from_directory, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from backend.config import Config
from backend.database.connection import Database
from backend.utils.helpers import api_response

# Import Blueprints
from backend.routes.auth_routes import auth_bp
from backend.routes.image_routes import image_bp
from backend.routes.analysis_routes import analysis_bp
from backend.routes.prediction_routes import prediction_bp
from backend.routes.reliability_routes import reliability_bp
from backend.routes.memory_routes import memory_bp
from backend.routes.experiment_routes import experiment_bp
from backend.routes.disagreement_routes import disagreement_bp
from backend.routes.failure_routes import failure_bp
from backend.routes.learning_routes import learning_bp
from backend.routes.annotation_routes import annotation_bp
from backend.routes.model_routes import model_bp
from backend.routes.dataset_routes import dataset_bp
from backend.routes.case_routes import case_bp
from backend.routes.report_routes import report_bp
from backend.routes.dashboard_routes import dashboard_bp
from backend.routes.user_routes import user_bp
from backend.routes.adjudication_routes import adjudication_bp
from backend.routes.settings_routes import settings_bp

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Enable CORS
    CORS(app, resources={r"/*": {"origins": "*"}})

    # Setup JWT
    jwt = JWTManager(app)

    @jwt.unauthorized_loader
    def unauthorized_callback(callback):
        return api_response(success=False, error="Missing or invalid authentication token", status_code=401)

    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return api_response(success=False, error="Authentication token has expired. Please log in again.", status_code=401)

    # Static file serving routes
    @app.route("/uploads/<path:filename>")
    def serve_uploads(filename):
        return send_from_directory(Config.UPLOAD_FOLDER, filename)

    @app.route("/reports/<path:filename>")
    def serve_reports(filename):
        return send_from_directory(Config.REPORTS_FOLDER, filename)

    @app.route("/reference_images/<path:filename>")
    def serve_reference(filename):
        return send_from_directory(Config.REFERENCE_FOLDER, filename)

    # Health check
    @app.route("/api/health", methods=["GET"])
    def health_check():
        db_ok = Database.ping()
        return api_response(
            success=True,
            data={
                "status": "healthy" if db_ok else "database_disconnected",
                "mongodb_connected": db_ok,
                "version": Config.DEFAULT_MODEL_VERSION
            }
        )

    # Register Blueprints
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(image_bp, url_prefix="/api/images")
    app.register_blueprint(analysis_bp, url_prefix="/api/analyze")
    app.register_blueprint(prediction_bp, url_prefix="/api/predict")
    app.register_blueprint(reliability_bp, url_prefix="/api")
    app.register_blueprint(memory_bp, url_prefix="/api/memory")
    app.register_blueprint(experiment_bp, url_prefix="/api/experiments")
    app.register_blueprint(disagreement_bp, url_prefix="/api/disagreements")
    app.register_blueprint(failure_bp, url_prefix="/api/failures")
    app.register_blueprint(learning_bp, url_prefix="/api/learning")
    app.register_blueprint(annotation_bp, url_prefix="/api/annotations")
    app.register_blueprint(model_bp, url_prefix="/api/models")
    app.register_blueprint(dataset_bp, url_prefix="/api/datasets")
    app.register_blueprint(case_bp, url_prefix="/api/cases")
    app.register_blueprint(report_bp, url_prefix="/api/reports")
    app.register_blueprint(dashboard_bp, url_prefix="/api/dashboard")
    app.register_blueprint(user_bp, url_prefix="/api/users")
    app.register_blueprint(adjudication_bp, url_prefix="/api/adjudications")
    app.register_blueprint(settings_bp, url_prefix="/api/settings")

    # Error Handlers
    @app.errorhandler(404)
    def not_found(e):
        return api_response(success=False, error="Endpoint not found", status_code=404)

    @app.errorhandler(500)
    def internal_error(e):
        return api_response(success=False, error="Internal server error", status_code=500)

    return app

app = create_app()

if __name__ == "__main__":
    from backend.seed import seed_database
    try:
        seed_database()
    except Exception as e:
        print(f"Seed note: {e}")

    print("Starting TrustGI API Server on http://127.0.0.1:5000 ...")
    app.run(host="0.0.0.0", port=5000, debug=False)
