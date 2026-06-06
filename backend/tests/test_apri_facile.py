"""Backend API tests for Apri Facile.

Covers:
- Health/root endpoint
- File CRUD (Libreria)
- Conversions: text->pdf, pdf->text round-trip, extract (txt/docx), word->pdf
- Error handling for invalid base64 payloads
"""
import base64
import io

import pytest
import requests
from pypdf import PdfReader
import docx


# ----------------------------- Helpers -----------------------------
def _make_docx_bytes(paragraphs: list[str]) -> bytes:
    buf = io.BytesIO()
    d = docx.Document()
    for p in paragraphs:
        d.add_paragraph(p)
    d.save(buf)
    return buf.getvalue()


# ----------------------------- Tests -----------------------------
class TestHealth:
    def test_root(self, api_client: requests.Session, base_url: str):
        r = api_client.get(f"{base_url}/api/")
        assert r.status_code == 200
        body = r.json()
        assert "message" in body
        assert "Apri Facile" in body["message"]


class TestFiles:
    """CRUD on /api/files (Libreria)."""

    def test_create_list_delete_no_mongo_id(self, api_client, base_url):
        payload = {
            "name": "TEST_documento.pdf",
            "ext": "pdf",
            "category": "altro",  # should be auto-categorized to "pdf"
            "size": 1234,
            "uri": "file:///tmp/TEST_documento.pdf",
        }
        # Create
        r = api_client.post(f"{base_url}/api/files", json=payload)
        assert r.status_code == 200, r.text
        created = r.json()
        assert "_id" not in created
        assert created["name"] == payload["name"]
        assert created["ext"] == "pdf"
        assert created["category"] == "pdf"  # auto categorized from ext
        assert created["size"] == 1234
        assert "id" in created and len(created["id"]) > 0
        assert "opened_at" in created
        file_id = created["id"]

        # List
        r = api_client.get(f"{base_url}/api/files")
        assert r.status_code == 200
        rows = r.json()
        assert isinstance(rows, list)
        for row in rows:
            assert "_id" not in row
        ids = [row["id"] for row in rows]
        assert file_id in ids
        # Ordering: opened_at desc -> our just-created file should be among first entries
        opened_dates = [row["opened_at"] for row in rows]
        assert opened_dates == sorted(opened_dates, reverse=True)

        # Delete
        r = api_client.delete(f"{base_url}/api/files/{file_id}")
        assert r.status_code == 200
        assert r.json() == {"ok": True}

        # Delete again -> 404
        r = api_client.delete(f"{base_url}/api/files/{file_id}")
        assert r.status_code == 404

    def test_delete_unknown_returns_404(self, api_client, base_url):
        r = api_client.delete(f"{base_url}/api/files/nonexistent-uuid-xyz")
        assert r.status_code == 404


class TestTextToPdf:
    def test_text_to_pdf_round_trip(self, api_client, base_url):
        text = "Ciao mondo!\nQuesto è un test di conversione testo→PDF.\nRiga finale."
        title = "TEST_documento"
        r = api_client.post(
            f"{base_url}/api/convert/text-to-pdf",
            json={"text": text, "title": title},
        )
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["filename"] == f"{title}.pdf"
        assert "base64" in body and len(body["base64"]) > 100

        # Decode base64 and verify it's a valid PDF
        pdf_bytes = base64.b64decode(body["base64"])
        assert pdf_bytes.startswith(b"%PDF"), "Output is not a valid PDF"

        # Verify it parses
        reader = PdfReader(io.BytesIO(pdf_bytes))
        assert len(reader.pages) >= 1

        # Round trip: send through pdf-to-text and verify our text is recoverable
        r2 = api_client.post(
            f"{base_url}/api/convert/pdf-to-text",
            json={"base64": body["base64"]},
        )
        assert r2.status_code == 200, r2.text
        out = r2.json()
        assert out["pages"] == len(reader.pages)
        # At least the unique phrase should be present
        assert "conversione testo" in out["text"].lower()


class TestPdfToText:
    def test_invalid_base64_returns_400(self, api_client, base_url):
        r = api_client.post(
            f"{base_url}/api/convert/pdf-to-text",
            json={"base64": "@@@not-valid-base64@@@"},
        )
        assert r.status_code == 400
        assert "detail" in r.json()

    def test_valid_base64_but_not_pdf_returns_400(self, api_client, base_url):
        not_pdf = base64.b64encode(b"questo non e' un pdf").decode()
        r = api_client.post(
            f"{base_url}/api/convert/pdf-to-text",
            json={"base64": not_pdf},
        )
        assert r.status_code == 400


class TestExtract:
    def test_extract_txt(self, api_client, base_url):
        content = "Riga uno\nRiga due\nFine."
        b64 = base64.b64encode(content.encode("utf-8")).decode()
        r = api_client.post(
            f"{base_url}/api/extract",
            json={"base64": b64, "filename": "TEST_nota.txt"},
        )
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["pages"] == 1
        assert "Riga uno" in body["text"]
        assert "Fine." in body["text"]

    def test_extract_docx(self, api_client, base_url):
        paragraphs = ["Titolo del documento", "Secondo paragrafo di prova.", "Ultima riga."]
        docx_bytes = _make_docx_bytes(paragraphs)
        b64 = base64.b64encode(docx_bytes).decode()
        r = api_client.post(
            f"{base_url}/api/extract",
            json={"base64": b64, "filename": "TEST_doc.docx"},
        )
        assert r.status_code == 200, r.text
        body = r.json()
        text = body["text"]
        for p in paragraphs:
            assert p in text

    def test_extract_invalid_base64_returns_400(self, api_client, base_url):
        r = api_client.post(
            f"{base_url}/api/extract",
            json={"base64": "@@@bad@@@", "filename": "x.txt"},
        )
        assert r.status_code == 400


class TestWordToPdf:
    def test_word_to_pdf(self, api_client, base_url):
        paragraphs = ["Documento di prova", "Convertimi in PDF, per favore."]
        docx_bytes = _make_docx_bytes(paragraphs)
        b64 = base64.b64encode(docx_bytes).decode()
        r = api_client.post(
            f"{base_url}/api/convert/word-to-pdf",
            json={"base64": b64, "filename": "TEST_doc.docx"},
        )
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["filename"] == "TEST_doc.pdf"
        pdf_bytes = base64.b64decode(body["base64"])
        assert pdf_bytes.startswith(b"%PDF")

        # Round-trip extraction to verify content survived
        r2 = api_client.post(
            f"{base_url}/api/convert/pdf-to-text",
            json={"base64": body["base64"]},
        )
        assert r2.status_code == 200
        out_text = r2.json()["text"]
        assert "prova" in out_text.lower()
