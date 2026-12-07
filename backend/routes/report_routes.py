import os
from flask import Blueprint, request, send_file
from backend.services.report_service import ReportService
from backend.config import Config
from backend.utils.helpers import api_response

report_bp = Blueprint("report_bp", __name__)

@report_bp.route("/generate", methods=["POST"])
def generate_report():
    data = request.get_json() or {}
    case_id = data.get("case_id")
    if not case_id:
        return api_response(success=False, error="case_id is required", status_code=400)

    try:
        report_meta = ReportService.generate_case_pdf(case_id)
        return api_response(success=True, message="PDF report generated", data=report_meta, status_code=201)
    except Exception as e:
        return api_response(success=False, error=str(e), status_code=500)

@report_bp.route("/<case_id>", methods=["GET"])
def get_report_file(case_id):
    filename = f"{case_id}_TrustGI_Analysis_Report.pdf"
    filepath = os.path.join(Config.REPORTS_FOLDER, filename)
    if not os.path.exists(filepath):
        # Generate on demand
        try:
            report_meta = ReportService.generate_case_pdf(case_id)
            filepath = report_meta["filepath"]
        except Exception as e:
            return api_response(success=False, error=str(e), status_code=404)

    return send_file(filepath, mimetype="application/pdf", as_attachment=True, download_name=filename)
