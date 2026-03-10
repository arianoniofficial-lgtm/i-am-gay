import base64
import json
import logging
import os
import re
import time
from pathlib import Path
from typing import Any, Dict, List, Optional

import httpx

logger = logging.getLogger(__name__)

OLLAMA_HOST  = os.getenv("OLLAMA_HOST", "http://localhost:11434")
VISION_MODEL = os.getenv("MODEL") or os.getenv("VISION_MODEL", "llava-phi3")
MIN_TEXT_CHARS = 80

EXTRACT_PROMPT = """You are a financial document parser.
Carefully read every number and label in this image.

Return ONLY a valid JSON object — no explanation, no markdown fences:
{
  "rows": [
    {"metric": "Revenue", "period_1": "1234", "period_2": "5678"},
    {"metric": "Net Income", "period_1": "234", "period_2": "456"}
  ],
  "dates": ["December 27, 2025", "December 28, 2024"],
  "headings": ["Income Statement", "Q1 2026"],
  "raw_text": "all readable text from the image"
}

Rules:
- Each row must have "metric" (the label) and one key per numeric column
- Strip $ signs and commas from numbers, keep negatives with - sign
- Parenthesised numbers like (1,234) mean negative: write -1234
- Output ONLY the JSON object"""


def _clean_number(val: Any) -> Optional[str]:
    if val is None:
        return None
    s = str(val).strip()
    if not s or s in ("$", "€", "£", "-", ""):
        return None
    s = re.sub(r"[$\u20ac\xa3\s]", "", s)
    s = re.sub(r"^\(([0-9,]+\.?\d*)\)$", r"-\1", s)
    s = s.replace(",", "")
    try:
        float(s)
        return s
    except ValueError:
        return None


def _extract_period_headers(text: str) -> List[str]:
    flat = re.sub(r"\s+", " ", text)
    matches = re.findall(
        r"((?:January|February|March|April|May|June|July|August|September|"
        r"October|November|December)\s+\d{1,2},\s+\d{4})",
        flat,
    )
    if matches:
        return list(dict.fromkeys(matches))
    yr = re.findall(r"(?:FY|Year Ended|Q\d)\s*(\d{4})", flat)
    if yr:
        return [f"FY {y}" for y in dict.fromkeys(yr)]
    return ["period_1", "period_2"]


def _pymupdf_tables(pdf_path: str) -> Dict[str, Any]:
    import fitz

    doc = fitz.open(pdf_path)
    all_rows: List[Dict[str, str]] = []
    all_dates: List[str] = []
    all_headings: List[str] = []
    raw_text_parts: List[str] = []

    for page in doc:
        page_text = page.get_text()
        raw_text_parts.append(page_text)

        for line in page_text.splitlines():
            line = line.strip()
            if line and len(line) < 80 and not re.search(r"\d{4,}", line):
                all_headings.append(line)

        dates = re.findall(
            r"(?:January|February|March|April|May|June|July|August|September|"
            r"October|November|December)\s+\d{1,2},\s+\d{4}",
            page_text,
        )
        all_dates.extend(dates)

        periods = _extract_period_headers(page_text)

        try:
            tab_finder = page.find_tables()
            tables = tab_finder.tables
        except Exception:
            tables = []

        for tbl in tables:
            raw = tbl.extract()
            if not raw:
                continue
            for raw_row in raw:
                if not raw_row:
                    continue
                label = str(raw_row[0] or "").strip()
                if not label or label in ("", "$", "\u20ac"):
                    continue
                numeric_cells = [_clean_number(c) for c in raw_row[1:]]
                numeric_cells = [n for n in numeric_cells if n is not None]
                if not numeric_cells:
                    all_headings.append(label)
                    continue
                row: Dict[str, str] = {"metric": label}
                for idx, val in enumerate(numeric_cells):
                    if idx < len(periods):
                        row[periods[idx]] = val
                    else:
                        row[f"value_{idx+1}"] = val
                all_rows.append(row)

    doc.close()
    logger.info("PyMuPDF tables | pdf=%s rows=%d dates=%d", pdf_path, len(all_rows), len(all_dates))
    return {
        "rows":     all_rows,
        "dates":    list(dict.fromkeys(all_dates)),
        "headings": list(dict.fromkeys(h for h in all_headings if h)),
        "raw_text": "\n".join(raw_text_parts),
    }


def _pymupdf_text_only(pdf_path: str) -> Dict[str, Any]:
    import fitz

    doc = fitz.open(pdf_path)
    pages_text = [page.get_text() for page in doc]
    doc.close()
    full_text = "\n".join(pages_text)

    dates = re.findall(
        r"(?:January|February|March|April|May|June|July|August|September|"
        r"October|November|December)\s+\d{1,2},\s+\d{4}",
        full_text,
    )
    headings = [
        ln.strip() for ln in full_text.splitlines()
        if ln.strip() and len(ln.strip()) < 80 and not re.search(r"\d{5,}", ln)
    ]
    logger.info("PyMuPDF text-only | pdf=%s chars=%d", pdf_path, len(full_text))
    return {
        "rows":     [],
        "dates":    list(dict.fromkeys(dates)),
        "headings": list(dict.fromkeys(headings[:40])),
        "raw_text": full_text,
    }


def _pdf_has_text(pdf_path: str) -> bool:
    import fitz
    doc = fitz.open(pdf_path)
    total_chars = sum(len(page.get_text()) for page in doc)
    doc.close()
    return total_chars >= MIN_TEXT_CHARS


def _image_to_b64(image_bytes: bytes) -> str:
    return base64.b64encode(image_bytes).decode("utf-8")


def _pdf_page_to_png(pdf_path: str, page_index: int) -> bytes:
    import fitz
    doc = fitz.open(pdf_path)
    pix = doc[page_index].get_pixmap(dpi=120)
    png = pix.tobytes("png")
    doc.close()
    return png


def _ask_vision_llm(image_b64: str, page_label: str = "") -> Dict[str, Any]:
    payload = {
        "model":   VISION_MODEL,
        "prompt":  EXTRACT_PROMPT,
        "images":  [image_b64],
        "stream":  False,
        "options": {"temperature": 0.05, "num_predict": -1, "num_ctx": 4096},
    }
    logger.info(
        "Vision LLM request | model=%s page=%s image_b64_chars=%d",
        VISION_MODEL, page_label, len(image_b64),
    )
    logger.debug("Vision LLM prompt:\n%s", EXTRACT_PROMPT)
    t0 = time.perf_counter()
    try:
        resp = httpx.post(f"{OLLAMA_HOST}/api/generate", json=payload, timeout=180)
        resp.raise_for_status()
        raw = resp.json().get("response", "")
        elapsed = time.perf_counter() - t0
        logger.info(
            "Vision LLM response | page=%s response_chars=%d elapsed=%.1fs",
            page_label, len(raw), elapsed,
        )
        logger.debug("Vision LLM raw response [%s]:\n%s", page_label, raw)
        return _parse_llm_json(raw)
    except Exception as exc:
        logger.error("Vision LLM error | page=%s error=%s", page_label, exc)
        return {"rows": [], "dates": [], "headings": [], "raw_text": ""}


def _parse_llm_json(text: str) -> Dict[str, Any]:
    text = text.strip()
    text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.MULTILINE)
    text = re.sub(r"```\s*$", "", text, flags=re.MULTILINE)
    text = text.strip()

    for candidate in [text, re.search(r"\{[\s\S]+\}", text)]:
        if candidate is None:
            continue
        s = candidate if isinstance(candidate, str) else candidate.group()
        try:
            data = json.loads(s)
            return {
                "rows":     data.get("rows")     or [],
                "dates":    data.get("dates")    or [],
                "headings": data.get("headings") or [],
                "raw_text": data.get("raw_text") or "",
            }
        except (json.JSONDecodeError, AttributeError):
            continue

    logger.warning("Vision LLM returned unparseable JSON. Raw (first 300): %s", text[:300])
    return {"rows": [], "dates": [], "headings": [], "raw_text": text}


class VisionService:
    def process_document(self, file_path: str) -> Dict[str, Any]:
        ext = Path(file_path).suffix.lower()

        if ext in {".png", ".jpg", ".jpeg", ".webp", ".tiff", ".bmp"}:
            logger.info("Image file | path=%s model=%s", file_path, VISION_MODEL)
            with open(file_path, "rb") as f:
                return _ask_vision_llm(_image_to_b64(f.read()), page_label="image")

        if ext == ".pdf":
            if _pdf_has_text(file_path):
                logger.info("Digital PDF | path=%s using PyMuPDF", file_path)
                result = _pymupdf_tables(file_path)
                if result["rows"]:
                    logger.info("Table extraction complete | rows=%d", len(result["rows"]))
                    return result
                logger.info("No tables found | falling back to text-only extraction")
                return _pymupdf_text_only(file_path)
            else:
                import fitz
                doc = fitz.open(file_path)
                n = min(len(doc), 10)
                doc.close()
                logger.info("Scanned PDF | path=%s pages=%d model=%s", file_path, n, VISION_MODEL)
                page_results = []
                for i in range(n):
                    png = _pdf_page_to_png(file_path, i)
                    page_results.append(_ask_vision_llm(_image_to_b64(png), page_label=f"page_{i+1}"))
                merged: Dict[str, Any] = {"rows": [], "dates": [], "headings": [], "raw_text": ""}
                for p in page_results:
                    merged["rows"].extend(p.get("rows") or [])
                    merged["dates"].extend(p.get("dates") or [])
                    merged["headings"].extend(p.get("headings") or [])
                    merged["raw_text"] += "\n" + p.get("raw_text", "")
                logger.info(
                    "Scanned PDF merge complete | total_rows=%d total_chars=%d",
                    len(merged["rows"]), len(merged["raw_text"]),
                )
                return merged

        logger.warning("Unsupported file type | path=%s ext=%s", file_path, ext)
        return {"rows": [], "dates": [], "headings": [], "raw_text": ""}
