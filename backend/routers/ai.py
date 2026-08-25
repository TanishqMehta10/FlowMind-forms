from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
import io
import base64
from typing import Dict, Any, List, Optional
try:
    from backend.models import (
        GenerateFormRequest, FormResponse, AutocorrectFormRequest, AutocorrectResponse,
        TranslateTextRequest, TranslateTextResponse, TranslateFormSchemaRequest,
        TranslateFormSchemaResponse, QRCodeRequest
    )
    from backend.ai_engine import (
        generate_form_with_langchain, autocorrect_form_with_langchain,
        translate_text_with_indictrans2, translate_form_schema_with_indictrans2
    )
    from backend.qr_service import generate_qr_png_bytes, generate_qr_svg_string
except ImportError:
    from models import (
        GenerateFormRequest, FormResponse, AutocorrectFormRequest, AutocorrectResponse,
        TranslateTextRequest, TranslateTextResponse, TranslateFormSchemaRequest,
        TranslateFormSchemaResponse, QRCodeRequest
    )
    from ai_engine import (
        generate_form_with_langchain, autocorrect_form_with_langchain,
        translate_text_with_indictrans2, translate_form_schema_with_indictrans2
    )
    from qr_service import generate_qr_png_bytes, generate_qr_svg_string

router = APIRouter(tags=["FlowMind AI & Copilot"])

# ============ FlowMind AI Core Endpoints ============
@router.post("/api/v1/ai/generate", response_model=FormResponse)
@router.post("/api/generate-form", response_model=FormResponse)
@router.post("/api/forms/generate", response_model=FormResponse)
def ai_generate_form(req: GenerateFormRequest):
    if not req.prompt.strip():
        raise HTTPException(status_code=400, detail="Prompt text cannot be empty.")
    result = generate_form_with_langchain(req.prompt, req.target_language)
    return result

@router.post("/api/v1/ai/analyze", response_model=AutocorrectResponse)
@router.post("/api/autocorrect-form", response_model=AutocorrectResponse)
def ai_analyze_form(req: AutocorrectFormRequest):
    raw_fields = [f.dict() for f in req.fields]
    result = autocorrect_form_with_langchain(req.title, req.description or "", raw_fields)
    return result

@router.get("/api/v1/ai/health")
def ai_health_check():
    return {
        "status": "online",
        "engine": "FlowMind AI LangChain + Groq + IndicTrans2",
        "langchain_ready": True,
        "indictrans2_ready": True,
    }

# ============ Multilingual Translation Endpoints ============
@router.post("/api/translate", response_model=TranslateTextResponse)
def translate_text(req: TranslateTextRequest):
    if not req.text.strip():
        raise HTTPException(status_code=400, detail="Text parameter cannot be empty.")
    translated = translate_text_with_indictrans2(
        req.text, req.target_language, req.source_language or "eng_Latn"
    )
    return {
        "original_text": req.text,
        "translated_text": translated,
        "source_language": req.source_language or "eng_Latn",
        "target_language": req.target_language,
    }

@router.post("/api/forms/translate", response_model=TranslateFormSchemaResponse)
def translate_form_schema(req: TranslateFormSchemaRequest):
    raw_fields = [f.dict() for f in req.fields]
    res = translate_form_schema_with_indictrans2(
        req.title, req.description or "", raw_fields, req.target_language, req.source_language or "eng_Latn"
    )
    return res

# ============ Vector QR Code Endpoints ============
@router.post("/api/qr-code")
def generate_qr_code_json(req: QRCodeRequest):
    png_bytes = generate_qr_png_bytes(req.url, req.title)
    base64_png = base64.b64encode(png_bytes).decode("utf-8")
    svg_str = generate_qr_svg_string(req.url, req.title)
    return {
        "png_data_url": f"data:image/png;base64,{base64_png}",
        "svg": svg_str,
        "url": req.url
    }

@router.post("/api/qr/generate")
def generate_qr_code(req: QRCodeRequest, format: str = Query("png", description="png or svg")):
    if format.lower() == "svg":
        svg_str = generate_qr_svg_string(req.url, req.title)
        return StreamingResponse(io.BytesIO(svg_str.encode("utf-8")), media_type="image/svg+xml")
    png_bytes = generate_qr_png_bytes(req.url, req.title)
    return StreamingResponse(io.BytesIO(png_bytes), media_type="image/png")

@router.get("/api/qr/generate")
def generate_qr_code_get(url: str = Query(..., description="Target Form URL"), title: Optional[str] = Query(None), format: str = Query("png")):
    if format.lower() == "svg":
        svg_str = generate_qr_svg_string(url, title)
        return StreamingResponse(io.BytesIO(svg_str.encode("utf-8")), media_type="image/svg+xml")
    png_bytes = generate_qr_png_bytes(url, title)
    return StreamingResponse(io.BytesIO(png_bytes), media_type="image/png")

@router.get("/api/forms/{form_id}/qr")
def generate_form_qr_get(form_id: str, format: str = Query("png")):
    target_url = f"https://flowmindforms-fd41c.web.app/#/f/{form_id}"
    if format.lower() == "svg":
        svg_str = generate_qr_svg_string(target_url, f"Form {form_id}")
        return StreamingResponse(io.BytesIO(svg_str.encode("utf-8")), media_type="image/svg+xml")
    png_bytes = generate_qr_png_bytes(target_url, f"Form {form_id}")
    return StreamingResponse(io.BytesIO(png_bytes), media_type="image/png")
