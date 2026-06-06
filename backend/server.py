from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import base64
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone

# Conversion / extraction libraries
from pypdf import PdfReader
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer
from reportlab.lib.enums import TA_LEFT
import docx
import openpyxl
from pptx import Presentation


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Apri Facile API")
api_router = APIRouter(prefix="/api")


# ----------------------------- Models -----------------------------
class FileRecord(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    ext: str = ""
    category: str = "altro"          # pdf | word | excel | ppt | image | audio | video | text | altro
    size: int = 0                    # bytes
    uri: str = ""                    # local device uri to reopen the file
    opened_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class FileCreate(BaseModel):
    name: str
    ext: str = ""
    category: str = "altro"
    size: int = 0
    uri: str = ""


class TextToPdfInput(BaseModel):
    text: str
    title: Optional[str] = "Documento"


class Base64Input(BaseModel):
    base64: str
    filename: Optional[str] = "file"


class TextResult(BaseModel):
    text: str
    pages: int = 0


class PdfResult(BaseModel):
    filename: str
    base64: str


# ----------------------------- Helpers -----------------------------
def _categorize(ext: str) -> str:
    ext = (ext or "").lower().lstrip(".")
    mapping = {
        "pdf": "pdf",
        "doc": "word", "docx": "word", "rtf": "word", "odt": "word",
        "xls": "excel", "xlsx": "excel", "csv": "excel", "ods": "excel",
        "ppt": "ppt", "pptx": "ppt", "odp": "ppt",
        "png": "image", "jpg": "image", "jpeg": "image", "gif": "image",
        "webp": "image", "heic": "image", "bmp": "image", "svg": "image",
        "mp3": "audio", "wav": "audio", "aac": "audio", "flac": "audio", "ogg": "audio", "m4a": "audio",
        "mp4": "video", "mov": "video", "avi": "video", "mkv": "video", "webm": "video",
        "txt": "text", "md": "text", "json": "text", "xml": "text", "html": "text",
        "js": "text", "py": "text", "css": "text", "ts": "text", "log": "text",
    }
    return mapping.get(ext, "altro")


def _text_to_pdf_bytes(text: str, title: str) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4,
        leftMargin=2 * cm, rightMargin=2 * cm,
        topMargin=2 * cm, bottomMargin=2 * cm,
        title=title,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "TitoloDoc", parent=styles["Heading1"],
        fontName="Helvetica-Bold", fontSize=18, spaceAfter=18, textColor="#111111",
    )
    body_style = ParagraphStyle(
        "CorpoDoc", parent=styles["Normal"],
        fontName="Helvetica", fontSize=11, leading=17, alignment=TA_LEFT, textColor="#222222",
    )
    story = []
    if title:
        story.append(Paragraph(_escape(title), title_style))
    for raw_line in text.split("\n"):
        line = raw_line.rstrip()
        if line.strip() == "":
            story.append(Spacer(1, 10))
        else:
            story.append(Paragraph(_escape(line), body_style))
    if not story:
        story.append(Paragraph(" ", body_style))
    doc.build(story)
    return buf.getvalue()


def _escape(s: str) -> str:
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def _extract_pdf(data: bytes) -> TextResult:
    reader = PdfReader(io.BytesIO(data))
    pages = []
    for page in reader.pages:
        pages.append(page.extract_text() or "")
    return TextResult(text="\n\n".join(pages).strip(), pages=len(reader.pages))


def _extract_docx(data: bytes) -> TextResult:
    document = docx.Document(io.BytesIO(data))
    parts = [p.text for p in document.paragraphs]
    # include tables
    for table in document.tables:
        for row in table.rows:
            cells = [c.text for c in row.cells]
            parts.append("\t".join(cells))
    return TextResult(text="\n".join(parts).strip(), pages=1)


def _extract_xlsx(data: bytes) -> TextResult:
    wb = openpyxl.load_workbook(io.BytesIO(data), data_only=True, read_only=True)
    out = []
    for ws in wb.worksheets:
        out.append(f"=== Foglio: {ws.title} ===")
        for row in ws.iter_rows(values_only=True):
            cells = ["" if c is None else str(c) for c in row]
            if any(cells):
                out.append("\t".join(cells))
        out.append("")
    return TextResult(text="\n".join(out).strip(), pages=len(wb.worksheets))


def _extract_pptx(data: bytes) -> TextResult:
    prs = Presentation(io.BytesIO(data))
    out = []
    for i, slide in enumerate(prs.slides, start=1):
        out.append(f"=== Diapositiva {i} ===")
        for shape in slide.shapes:
            if shape.has_text_frame:
                for para in shape.text_frame.paragraphs:
                    line = "".join(run.text for run in para.runs)
                    if line.strip():
                        out.append(line)
        out.append("")
    return TextResult(text="\n".join(out).strip(), pages=len(prs.slides))


def _extract_any(data: bytes, ext: str) -> TextResult:
    ext = (ext or "").lower().lstrip(".")
    if ext == "pdf":
        return _extract_pdf(data)
    if ext in ("docx", "doc"):
        return _extract_docx(data)
    if ext in ("xlsx", "xls"):
        return _extract_xlsx(data)
    if ext in ("pptx", "ppt"):
        return _extract_pptx(data)
    # plain text fallback
    try:
        return TextResult(text=data.decode("utf-8"), pages=1)
    except Exception:
        return TextResult(text=data.decode("latin-1", errors="replace"), pages=1)


# ----------------------------- Routes -----------------------------
@api_router.get("/")
async def root():
    return {"message": "Apri Facile API attiva"}


# --- File history (Libreria) ---
@api_router.post("/files", response_model=FileRecord)
async def create_file(input: FileCreate):
    category = input.category if input.category != "altro" else _categorize(input.ext)
    record = FileRecord(
        name=input.name, ext=input.ext.lower().lstrip("."),
        category=category, size=input.size,
    )
    await db.files.insert_one(record.model_dump())
    return record


@api_router.get("/files", response_model=List[FileRecord])
async def list_files():
    rows = await db.files.find({}, {"_id": 0}).sort("opened_at", -1).to_list(200)
    return [FileRecord(**r) for r in rows]


@api_router.delete("/files/{file_id}")
async def delete_file(file_id: str):
    res = await db.files.delete_one({"id": file_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="File non trovato")
    return {"ok": True}


# --- Conversions ---
@api_router.post("/convert/text-to-pdf", response_model=PdfResult)
async def text_to_pdf(input: TextToPdfInput):
    try:
        pdf_bytes = _text_to_pdf_bytes(input.text, input.title or "Documento")
    except Exception as e:
        logger.exception("text_to_pdf failed")
        raise HTTPException(status_code=500, detail=f"Errore nella creazione del PDF: {e}")
    name = (input.title or "documento").strip() or "documento"
    return PdfResult(filename=f"{name}.pdf", base64=base64.b64encode(pdf_bytes).decode())


@api_router.post("/convert/pdf-to-text", response_model=TextResult)
async def pdf_to_text(input: Base64Input):
    try:
        data = base64.b64decode(input.base64)
        return _extract_pdf(data)
    except Exception as e:
        logger.exception("pdf_to_text failed")
        raise HTTPException(status_code=400, detail=f"Impossibile leggere il PDF: {e}")


@api_router.post("/extract", response_model=TextResult)
async def extract_text(input: Base64Input):
    """Estrae il testo da PDF, Word, Excel, PowerPoint o file di testo."""
    try:
        data = base64.b64decode(input.base64)
        ext = Path(input.filename or "").suffix
        return _extract_any(data, ext)
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("extract failed")
        raise HTTPException(status_code=400, detail=f"Impossibile estrarre il testo: {e}")


@api_router.post("/convert/word-to-pdf", response_model=PdfResult)
async def word_to_pdf(input: Base64Input):
    try:
        data = base64.b64decode(input.base64)
        ext = Path(input.filename or "").suffix
        extracted = _extract_any(data, ext)
        title = Path(input.filename or "documento").stem
        pdf_bytes = _text_to_pdf_bytes(extracted.text, title)
    except Exception as e:
        logger.exception("word_to_pdf failed")
        raise HTTPException(status_code=400, detail=f"Conversione non riuscita: {e}")
    return PdfResult(filename=f"{title}.pdf", base64=base64.b64encode(pdf_bytes).decode())


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
