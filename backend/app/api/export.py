from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.services.export_service import (
    export_forms_to_csv,
    export_forms_to_excel,
    export_forms_to_pdf,
    export_submissions_to_csv,
    export_submissions_to_excel,
    export_submissions_to_pdf,
    export_workflows_to_csv,
    export_workflows_to_excel,
    export_workflows_to_pdf,
)

router = APIRouter(
    prefix="/export",
    tags=["Export"]
)


@router.get("/forms")
def download_forms_export(
    format: str = Query("csv", regex="^(csv|excel|pdf)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Downloads exported forms registry in CSV, Excel, or PDF format.
    Requires JWT authentication.
    """
    if format == "csv":
        data = export_forms_to_csv(db)
        return Response(
            content=data,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=forms_export.csv"}
        )
    elif format == "excel":
        data = export_forms_to_excel(db)
        return Response(
            content=data,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=forms_export.xlsx"}
        )
    else:
        data = export_forms_to_pdf(db)
        return Response(
            content=data,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=forms_export.pdf"}
        )


@router.get("/submissions")
def download_submissions_export(
    form_id: int | None = None,
    format: str = Query("csv", regex="^(csv|excel|pdf)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Downloads exported form submissions in CSV, Excel, or PDF format.
    Requires JWT authentication.
    """
    if format == "csv":
        data = export_submissions_to_csv(db, form_id)
        return Response(
            content=data,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=submissions_export.csv"}
        )
    elif format == "excel":
        data = export_submissions_to_excel(db, form_id)
        return Response(
            content=data,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=submissions_export.xlsx"}
        )
    else:
        data = export_submissions_to_pdf(db, form_id)
        return Response(
            content=data,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=submissions_export.pdf"}
        )


@router.get("/workflows")
def download_workflows_export(
    format: str = Query("csv", regex="^(csv|excel|pdf)$"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Downloads exported workflow instances in CSV, Excel, or PDF format.
    Requires JWT authentication.
    """
    if format == "csv":
        data = export_workflows_to_csv(db)
        return Response(
            content=data,
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=workflows_export.csv"}
        )
    elif format == "excel":
        data = export_workflows_to_excel(db)
        return Response(
            content=data,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={"Content-Disposition": "attachment; filename=workflows_export.xlsx"}
        )
    else:
        data = export_workflows_to_pdf(db)
        return Response(
            content=data,
            media_type="application/pdf",
            headers={"Content-Disposition": "attachment; filename=workflows_export.pdf"}
        )
