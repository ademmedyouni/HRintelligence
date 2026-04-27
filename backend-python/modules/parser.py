import fitz  # PyMuPDF
import os


def extract_text_from_pdf_bytes(pdf_bytes: bytes) -> str:
    """Extract raw text from PDF bytes (from HTTP upload)."""
    text = ""
    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
        for page in doc:
            text += page.get_text()
        doc.close()
    except Exception as e:
        text = f"[ERROR reading PDF: {e}]"
    return text.strip()


def extract_text_from_pdf_path(pdf_path: str) -> str:
    """Extract raw text from a PDF file path."""
    text = ""
    try:
        doc = fitz.open(pdf_path)
        for page in doc:
            text += page.get_text()
        doc.close()
    except Exception as e:
        text = f"[ERROR reading {pdf_path}: {e}]"
    return text.strip()


def load_cvs_from_folder(folder_path: str) -> dict:
    """
    Load all PDF CVs from a folder.
    Returns a dict: { filename: extracted_text }
    """
    cvs = {}
    if not os.path.exists(folder_path):
        return cvs
    for filename in os.listdir(folder_path):
        if filename.lower().endswith(".pdf"):
            full_path = os.path.join(folder_path, filename)
            cvs[filename] = extract_text_from_pdf_path(full_path)
    return cvs
