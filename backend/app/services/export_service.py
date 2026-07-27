import csv
import io
from datetime import datetime
from sqlalchemy.orm import Session, selectinload

from app.models.form import Form
from app.models.form_submission import FormSubmission
from app.models.workflow import WorkflowInstance

# openpyxl for Excel export
import openpyxl

# reportlab for PDF export
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle


def export_forms_to_csv(db: Session) -> bytes:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "ID", "Title", "Description", "Status", "Current Version", "Slug", "Is Public", "Is Archived", "Created At"
    ])
    
    forms = db.query(Form).order_by(Form.created_at.desc()).all()
    for f in forms:
        writer.writerow([
            f.id, f.title, f.description or "", f.status, f.current_version, f.slug or "", f.is_public, f.is_archived, f.created_at
        ])
        
    return output.getvalue().encode("utf-8")


def export_forms_to_excel(db: Session) -> bytes:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Forms"
    
    headers = ["ID", "Title", "Description", "Status", "Current Version", "Slug", "Is Public", "Is Archived", "Created At"]
    ws.append(headers)
    
    forms = db.query(Form).order_by(Form.created_at.desc()).all()
    for f in forms:
        ws.append([
            f.id, f.title, f.description or "", f.status, f.current_version, f.slug or "", f.is_public, f.is_archived, f.created_at.strftime("%Y-%m-%d %H:%M:%S") if f.created_at else ""
        ])
        
    buffer = io.BytesIO()
    wb.save(buffer)
    return buffer.getvalue()


def export_forms_to_pdf(db: Session) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    story = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        name="TitleStyle",
        parent=styles["Heading1"],
        textColor=colors.HexColor("#0f172a"),
        fontSize=18,
        spaceAfter=12
    )
    
    story.append(Paragraph("Forms Registry Report", title_style))
    story.append(Spacer(1, 10))
    
    # Table data
    data = [["ID", "Title", "Status", "Version", "Is Public", "Archived"]]
    forms = db.query(Form).order_by(Form.created_at.desc()).all()
    for f in forms:
        data.append([
            str(f.id),
            f.title[:30] + "..." if len(f.title) > 30 else f.title,
            f.status,
            str(f.current_version),
            "Yes" if f.is_public else "No",
            "Yes" if f.is_archived else "No"
        ])
        
    t = Table(data)
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0f172a")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 6),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor("#f8fafc")),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
    ]))
    
    story.append(t)
    doc.build(story)
    return buffer.getvalue()


def export_submissions_to_csv(db: Session, form_id: int | None = None) -> bytes:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Submission ID", "Form ID", "Submitted At", "IP Address", "User Agent", "Status", "Answers"])
    
    query = db.query(FormSubmission).options(selectinload(FormSubmission.answers))
    if form_id:
        query = query.filter(FormSubmission.form_id == form_id)
    submissions = query.order_by(FormSubmission.submitted_at.desc()).all()
    
    for s in submissions:
        answers_str = "; ".join([f"{a.field_label or a.field_key}: {a.answer_value or ''}" for a in s.answers])
        writer.writerow([
            s.id, s.form_id, s.submitted_at, s.ip_address or "", s.user_agent or "", s.status, answers_str
        ])
        
    return output.getvalue().encode("utf-8")


def export_submissions_to_excel(db: Session, form_id: int | None = None) -> bytes:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Submissions"
    
    headers = ["Submission ID", "Form ID", "Submitted At", "IP Address", "User Agent", "Status", "Answers"]
    ws.append(headers)
    
    query = db.query(FormSubmission).options(selectinload(FormSubmission.answers))
    if form_id:
        query = query.filter(FormSubmission.form_id == form_id)
    submissions = query.order_by(FormSubmission.submitted_at.desc()).all()
    
    for s in submissions:
        answers_str = "; ".join([f"{a.field_label or a.field_key}: {a.answer_value or ''}" for a in s.answers])
        ws.append([
            s.id, s.form_id, s.submitted_at.strftime("%Y-%m-%d %H:%M:%S") if s.submitted_at else "", s.ip_address or "", s.user_agent or "", s.status, answers_str
        ])
        
    buffer = io.BytesIO()
    wb.save(buffer)
    return buffer.getvalue()


def export_submissions_to_pdf(db: Session, form_id: int | None = None) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    story = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        name="TitleStyle",
        parent=styles["Heading1"],
        textColor=colors.HexColor("#0f172a"),
        fontSize=18,
        spaceAfter=12
    )
    
    story.append(Paragraph("Form Submissions Report", title_style))
    story.append(Spacer(1, 10))
    
    data = [["ID", "Form ID", "Submitted At", "IP Address", "Status"]]
    query = db.query(FormSubmission)
    if form_id:
        query = query.filter(FormSubmission.form_id == form_id)
    submissions = query.order_by(FormSubmission.submitted_at.desc()).all()
    
    for s in submissions:
        data.append([
            str(s.id),
            str(s.form_id),
            s.submitted_at.strftime("%Y-%m-%d %H:%M") if s.submitted_at else "",
            s.ip_address or "N/A",
            s.status
        ])
        
    t = Table(data)
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0f172a")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 6),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor("#f8fafc")),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
    ]))
    
    story.append(t)
    doc.build(story)
    return buffer.getvalue()


def export_workflows_to_csv(db: Session) -> bytes:
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Workflow Instance ID", "Definition ID", "Submission ID", "Status", "Started At", "Completed At"])
    
    workflows = db.query(WorkflowInstance).order_by(WorkflowInstance.created_at.desc()).all()
    for w in workflows:
        writer.writerow([
            w.id, w.workflow_definition_id, w.submission_id, w.status, w.started_at, w.completed_at or ""
        ])
        
    return output.getvalue().encode("utf-8")


def export_workflows_to_excel(db: Session) -> bytes:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Workflows"
    
    headers = ["Workflow Instance ID", "Definition ID", "Submission ID", "Status", "Started At", "Completed At"]
    ws.append(headers)
    
    workflows = db.query(WorkflowInstance).order_by(WorkflowInstance.created_at.desc()).all()
    for w in workflows:
        ws.append([
            w.id, w.workflow_definition_id, w.submission_id, w.status, w.started_at.strftime("%Y-%m-%d %H:%M:%S") if w.started_at else "", w.completed_at.strftime("%Y-%m-%d %H:%M:%S") if w.completed_at else ""
        ])
        
    buffer = io.BytesIO()
    wb.save(buffer)
    return buffer.getvalue()


def export_workflows_to_pdf(db: Session) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter)
    story = []
    
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        name="TitleStyle",
        parent=styles["Heading1"],
        textColor=colors.HexColor("#0f172a"),
        fontSize=18,
        spaceAfter=12
    )
    
    story.append(Paragraph("Workflow Instances Report", title_style))
    story.append(Spacer(1, 10))
    
    data = [["ID", "Definition ID", "Submission ID", "Status", "Started At"]]
    workflows = db.query(WorkflowInstance).order_by(WorkflowInstance.created_at.desc()).all()
    for w in workflows:
        data.append([
            str(w.id),
            str(w.workflow_definition_id),
            str(w.submission_id),
            w.status,
            w.started_at.strftime("%Y-%m-%d %H:%M") if w.started_at else ""
        ])
        
    t = Table(data)
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0f172a")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 6),
        ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor("#f8fafc")),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
    ]))
    
    story.append(t)
    doc.build(story)
    return buffer.getvalue()
