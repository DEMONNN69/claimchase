"""
AI service for document summarization and draft email generation via OpenRouter.
"""
import io
import json
import logging
import requests
from django.conf import settings

logger = logging.getLogger(__name__)

OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions"
DEFAULT_MODEL = "google/gemini-2.0-flash-001"


def _call_openrouter(messages: list, max_tokens: int = 500) -> str:
    api_key = getattr(settings, 'OPENROUTER_API_KEY', '')
    if not api_key:
        raise ValueError("OPENROUTER_API_KEY not configured")

    model = getattr(settings, 'OPENROUTER_MODEL', DEFAULT_MODEL)
    payload = json.dumps({
        "model": model,
        "messages": messages,
        "max_tokens": max_tokens,
    })
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": "https://amicusclaims.ai",
        "X-OpenRouter-Title": "ClaimChase",
    }

    last_exc = None
    for attempt in range(3):
        try:
            response = requests.post(
                url=OPENROUTER_API_URL,
                headers=headers,
                data=payload,
                timeout=60,
            )
            response.raise_for_status()
            return response.json()["choices"][0]["message"]["content"].strip()
        except requests.exceptions.HTTPError as exc:
            if exc.response is not None and exc.response.status_code in (502, 503, 504):
                logger.warning("OpenRouter transient error (attempt %d/3): %s", attempt + 1, exc)
                last_exc = exc
                continue
            raise
        except requests.exceptions.Timeout as exc:
            logger.warning("OpenRouter timeout (attempt %d/3)", attempt + 1)
            last_exc = exc
            continue

    raise last_exc


def extract_text_from_file(file) -> str:
    """Extract text content from an uploaded file. Returns empty string on failure."""
    content_type = getattr(file, 'content_type', '') or ''

    if 'pdf' in content_type:
        try:
            import pypdf
            file.seek(0)
            reader = pypdf.PdfReader(io.BytesIO(file.read()))
            text = "".join((page.extract_text() or "") for page in reader.pages[:10])
            file.seek(0)
            return text[:5000]
        except ImportError:
            logger.warning("pypdf not installed; skipping PDF text extraction")
        except Exception as e:
            logger.warning("PDF text extraction failed: %s", e)
        try:
            file.seek(0)
        except Exception:
            pass
        return ""

    if 'text' in content_type:
        try:
            file.seek(0)
            text = file.read().decode('utf-8', errors='ignore')
            file.seek(0)
            return text[:5000]
        except Exception:
            return ""

    return ""


def generate_document_summary(
    file_name: str,
    document_type: str,
    description: str,
    text_content: str = "",
) -> str:
    """
    Generate a concise AI summary of a document.
    Returns empty string if OpenRouter is not configured or the call fails.
    """
    try:
        parts = [
            f"Document type: {document_type}",
            f"File name: {file_name}",
        ]
        if description:
            parts.append(f"User description: {description}")
        if text_content:
            parts.append(f"Document content:\n{text_content[:3000]}")

        if text_content:
            instruction = (
                "Summarize this insurance document in 2-3 sentences. "
                "Focus on key facts relevant to an insurance grievance claim."
            )
        else:
            instruction = (
                "Based only on the document type and filename below, write a 2-3 sentence "
                "description of what this document likely represents in an insurance grievance context. "
                "Do NOT ask for more information or say content is missing — just describe it."
            )

        messages = [{
            "role": "user",
            "content": instruction + "\n\n" + "\n".join(parts),
        }]
        return _call_openrouter(messages, max_tokens=200)
    except Exception as e:
        logger.warning("Document summary generation failed: %s", e)
        return ""


def generate_draft_email(case, document_summaries: list) -> str:
    """
    Generate a personalized grievance email body using case details and document summaries.
    """
    insurance_name = (
        case.insurance_company.name
        if case.insurance_company
        else case.insurance_company_name
    )

    parts = [
        f"Insurance Company: {insurance_name}",
        f"Insurance Type: {case.get_insurance_type_display()}",
        f"Policy Number: {case.policy_number}",
        f"Date of Incident: {case.date_of_incident}",
        f"Grievance Description: {case.description}",
    ]

    non_empty_summaries = [s for s in document_summaries if s]
    if non_empty_summaries:
        parts.append("\nSupporting Documents:")
        for i, summary in enumerate(non_empty_summaries, 1):
            parts.append(f"  {i}. {summary}")

    messages = [
        {
            "role": "system",
            "content": (
                "You are an expert insurance grievance letter writer in India. "
                "You write formal, professional, and compelling grievance letters "
                "that reference IRDAI (Insurance Regulatory and Development Authority of India) "
                "regulations when relevant."
            ),
        },
        {
            "role": "user",
            "content": (
                "Write a formal grievance email body for the following insurance case. "
                "Start with 'Dear Grievance Officer,' and end with 'Regards,\n[Your Name]'. "
                "Be specific, cite relevant IRDAI guidelines (e.g., the 15-day resolution mandate), "
                "and clearly state the grievance and the requested remedy.\n\n"
                "Case Details:\n" + "\n".join(parts)
            ),
        },
    ]

    return _call_openrouter(messages, max_tokens=1000)
