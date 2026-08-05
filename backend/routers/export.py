from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
import io
import csv
try:
    from backend.database import db_get_form, db_get_form_fields, db_get_submissions
except ImportError:
    from database import db_get_form, db_get_form_fields, db_get_submissions

router = APIRouter(prefix="/export", tags=["Data Export"])

@router.get("/forms/{form_id}")
def export_form_schema(form_id: str, format: str = Query("csv", description="csv, excel, or pdf")):
    form = db_get_form(form_id) or {"title": "Form Schema", "description": "Export"}
    fields = db_get_form_fields(form_id)
    
    fmt = format.lower()
    if fmt in ["csv", "excel"]:
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Field ID", "Label", "Type", "Required", "Placeholder", "Options"])
        for f in fields:
            writer.writerow([
                f.get("id"), f.get("label"), f.get("type"),
                "Yes" if f.get("required") else "No",
                f.get("placeholder", ""),
                ", ".join(f.get("options") or [])
            ])
        output.seek(0)
        media = "text/csv" if fmt == "csv" else "application/vnd.ms-excel"
        filename = f"{form.get('title', 'form')}_schema.{fmt}"
        return StreamingResponse(
            io.BytesIO(output.getvalue().encode("utf-8")),
            media_type=media,
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    
    pdf_content = f"FlowMind AI Form Export\nTitle: {form.get('title')}\nFields: {len(fields)}\n"
    return StreamingResponse(
        io.BytesIO(pdf_content.encode("utf-8")),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={form_id}_schema.pdf"}
    )

@router.get("/submissions/{form_id}")
def export_form_submissions(form_id: str, format: str = Query("csv", description="csv, excel, or pdf")):
    form = db_get_form(form_id) or {"title": "Form Submissions"}
    subs = db_get_submissions(form_id=form_id)
    
    fmt = format.lower()
    if fmt in ["csv", "excel"]:
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Submission ID", "Respondent", "Email", "Status", "Submitted At", "Data JSON"])
        for s in subs:
            writer.writerow([
                s.get("id"), s.get("respondent"), s.get("email"),
                s.get("status"), s.get("created_at"), str(s.get("data", {}))
            ])
        output.seek(0)
        media = "text/csv" if fmt == "csv" else "application/vnd.ms-excel"
        filename = f"{form.get('title', 'form')}_submissions.{fmt}"
        return StreamingResponse(
            io.BytesIO(output.getvalue().encode("utf-8")),
            media_type=media,
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    
    pdf_content = f"FlowMind AI Submissions Export\nForm: {form.get('title')}\nTotal Responses: {len(subs)}\n"
    return StreamingResponse(
        io.BytesIO(pdf_content.encode("utf-8")),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={form_id}_submissions.pdf"}
    )
