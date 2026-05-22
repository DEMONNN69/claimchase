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


def _call_openrouter(messages: list, max_tokens: int = 500, model: str = "") -> str:
    api_key = getattr(settings, 'OPENROUTER_API_KEY', '')
    if not api_key:
        raise ValueError("OPENROUTER_API_KEY not configured")
    resolved_model = model or getattr(settings, 'OPENROUTER_SUMMARY_MODEL', DEFAULT_MODEL)
    payload = json.dumps({
        "model": resolved_model,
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


IMAGE_MIME_TYPES = {
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif',
    'image/webp', 'image/tiff', 'image/bmp',
}


VISION_API_URL = "https://vision.googleapis.com/v1/images:annotate"


def _get_vision_auth_header() -> dict:
    """Return Authorization header using service account credentials, falling back to API key."""
    import base64 as _base64  # avoid name clash

    creds_path = getattr(settings, 'GOOGLE_APPLICATION_CREDENTIALS', '')
    if creds_path:
        try:
            from google.oauth2 import service_account
            from google.auth.transport.requests import Request as GoogleRequest
            creds = service_account.Credentials.from_service_account_file(
                creds_path,
                scopes=["https://www.googleapis.com/auth/cloud-vision"],
            )
            creds.refresh(GoogleRequest())
            return {"Authorization": f"Bearer {creds.token}"}
        except Exception as e:
            logger.warning("Service account auth failed: %s", e)

    # Fall back to API key
    api_key = getattr(settings, 'GOOGLE_CLOUD_VISION_API', '')
    if api_key:
        return {"_use_api_key": api_key}

    return {}


def _ocr_image_bytes(image_bytes: bytes, mime_type: str = 'image/jpeg') -> str:
    """Extract text from image bytes using Google Cloud Vision API (DOCUMENT_TEXT_DETECTION)."""
    import base64

    auth = _get_vision_auth_header()
    if not auth:
        logger.warning("Vision API not configured (no service account or API key); skipping OCR")
        return ""

    b64 = base64.b64encode(image_bytes).decode('utf-8')
    payload = {
        "requests": [{
            "image": {"content": b64},
            "features": [{"type": "DOCUMENT_TEXT_DETECTION", "maxResults": 1}],
        }]
    }

    try:
        if "_use_api_key" in auth:
            response = requests.post(
                VISION_API_URL,
                params={"key": auth["_use_api_key"]},
                json=payload,
                timeout=60,
            )
        else:
            response = requests.post(
                VISION_API_URL,
                headers={"Authorization": auth["Authorization"], "Content-Type": "application/json"},
                json=payload,
                timeout=60,
            )
        response.raise_for_status()
        data = response.json()
        annotation = data["responses"][0].get("fullTextAnnotation", {})
        return annotation.get("text", "").strip()
    except Exception as e:
        logger.warning("Google Vision OCR failed: %s", e)
        return ""


def extract_text_from_file(file) -> str:
    """Extract text content from an uploaded file. Returns empty string on failure."""
    content_type = getattr(file, 'content_type', '') or ''

    # --- Images: OCR via vision model ---
    if content_type in IMAGE_MIME_TYPES or content_type.startswith('image/'):
        try:
            file.seek(0)
            image_bytes = file.read()
            file.seek(0)
            return _ocr_image_bytes(image_bytes, mime_type=content_type)[:5000]
        except Exception as e:
            logger.warning("Image OCR failed: %s", e)
            return ""

    # --- PDFs: try text extraction first, fall back to per-page vision OCR ---
    if 'pdf' in content_type:
        extracted_text = ""
        try:
            import pypdf
            file.seek(0)
            reader = pypdf.PdfReader(io.BytesIO(file.read()))
            extracted_text = "".join((page.extract_text() or "") for page in reader.pages[:10])
            file.seek(0)
        except ImportError:
            logger.warning("pypdf not installed; skipping PDF text extraction")
        except Exception as e:
            logger.warning("PDF text extraction failed: %s", e)
            try:
                file.seek(0)
            except Exception:
                pass

        if extracted_text.strip():
            return extracted_text[:5000]

        # Scanned PDF — render pages to images and OCR
        try:
            import fitz  # pymupdf
            file.seek(0)
            pdf_bytes = file.read()
            file.seek(0)
            doc = fitz.open(stream=pdf_bytes, filetype="pdf")
            page_texts = []
            for page_num in range(min(len(doc), 5)):
                page = doc[page_num]
                mat = fitz.Matrix(2, 2)  # 2x zoom for better OCR accuracy
                pix = page.get_pixmap(matrix=mat)
                img_bytes = pix.tobytes("jpeg")
                ocr_text = _ocr_image_bytes(img_bytes, mime_type='image/jpeg')
                if ocr_text:
                    page_texts.append(ocr_text)
            doc.close()
            combined = "\n\n".join(page_texts)
            return combined[:5000]
        except ImportError:
            logger.warning("pymupdf not installed; cannot OCR scanned PDF pages")
        except Exception as e:
            logger.warning("Scanned PDF OCR failed: %s", e)
        return ""

    # --- Plain text ---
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
        from .models import AIConfig
        summary_model = AIConfig.get_config().summary_model
        return _call_openrouter(messages, max_tokens=200, model=summary_model)
    except Exception as e:
        logger.warning("Document summary generation failed: %s", e)
        return ""


def generate_draft_email(case, document_summaries: list) -> str:
    """
    Generate a structured HTML grievance email body using case details and document summaries.
    Output is HTML with tables, numbered facts, and a prayer section — styled after
    standard Indian insurance grievance letters.
    """
    insurance_name = (
        case.insurance_company.name
        if case.insurance_company
        else case.insurance_company_name
    )
    insurance_type = case.get_insurance_type_display()
    doc_context = ""
    non_empty_summaries = [s for s in document_summaries if s]
    if non_empty_summaries:
        doc_context = "\n\nSupporting Documents Uploaded:\n" + "\n".join(
            f"  {i}. {s}" for i, s in enumerate(non_empty_summaries, 1)
        )

    system_prompt = (
        "You are an expert Indian insurance grievance letter writer. "
        "You write formal, structured grievance letters that are persuasive, "
        "cite IRDAI regulations precisely, and follow the standard format used "
        "in successful Indian insurance grievance appeals."
    )

    user_prompt = f"""Write a complete formal insurance grievance email body for the case below.
Output ONLY valid email-safe HTML with inline styles. No markdown, no code fences, no text outside the HTML.

CASE DETAILS:
- Insurance Company: {insurance_name}
- Insurance Type: {insurance_type}
- Policy Number: {case.policy_number}
- Date of Incident: {case.date_of_incident}
- Grievance: {case.description}{doc_context}

HTML TEMPLATE TO FOLLOW (reproduce this structure, filling in real content):

<div style="font-family:Arial,sans-serif;font-size:14px;color:#1a1a1a;line-height:1.7;max-width:700px;">

  <p style="margin:0 0 16px 0;">Dear Grievance Officer,</p>

  <p style="margin:0 0 16px 0;">
    [Opening paragraph: who is writing, policy number, insurance type, and a clear one-sentence statement of the grievance.]
  </p>

  <!-- SECTION: Policy Details -->
  <p style="margin:0 0 8px 0;font-weight:bold;font-size:15px;border-bottom:2px solid #2563eb;padding-bottom:4px;color:#1e3a5f;">
    Policy Details
  </p>
  <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:13px;">
    <thead>
      <tr style="background-color:#2563eb;color:#ffffff;">
        <th style="padding:8px 12px;text-align:left;width:40%;">Detail</th>
        <th style="padding:8px 12px;text-align:left;">Information</th>
      </tr>
    </thead>
    <tbody>
      <tr style="background-color:#f0f4ff;">
        <td style="padding:7px 12px;border-bottom:1px solid #dce6ff;">Insurance Company</td>
        <td style="padding:7px 12px;border-bottom:1px solid #dce6ff;">[value]</td>
      </tr>
      <tr>
        <td style="padding:7px 12px;border-bottom:1px solid #dce6ff;">Policy Number</td>
        <td style="padding:7px 12px;border-bottom:1px solid #dce6ff;">[value]</td>
      </tr>
      <tr style="background-color:#f0f4ff;">
        <td style="padding:7px 12px;border-bottom:1px solid #dce6ff;">Policy Type</td>
        <td style="padding:7px 12px;border-bottom:1px solid #dce6ff;">[value]</td>
      </tr>
      <tr>
        <td style="padding:7px 12px;border-bottom:1px solid #dce6ff;">Policy Period</td>
        <td style="padding:7px 12px;border-bottom:1px solid #dce6ff;">[value]</td>
      </tr>
      <tr style="background-color:#f0f4ff;">
        <td style="padding:7px 12px;border-bottom:1px solid #dce6ff;">Claim / Incident Date</td>
        <td style="padding:7px 12px;border-bottom:1px solid #dce6ff;">[value]</td>
      </tr>
      <tr>
        <td style="padding:7px 12px;">Sum Insured / Claim Amount</td>
        <td style="padding:7px 12px;">[value]</td>
      </tr>
    </tbody>
  </table>

  <!-- SECTION: Incident / Claim Details — adapt rows to insurance type -->
  <!-- For health: Hospital, Admission Date, Discharge Date, Diagnosis, Treating Doctor -->
  <!-- For motor: Vehicle Details, Accident Date & Location, Workshop, Repair Estimate -->
  <!-- For life: Claimant Name, Insured Name, Date of Event, Claim Amount, Nominee -->
  <!-- For travel: Travel Dates, Destination, Nature of Loss, Amount Claimed -->
  <!-- For home/property: Property Address, Date of Loss, Nature of Damage, Surveyor Details -->
  <p style="margin:0 0 8px 0;font-weight:bold;font-size:15px;border-bottom:2px solid #2563eb;padding-bottom:4px;color:#1e3a5f;">
    Incident / Claim Details
  </p>
  <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:13px;">
    <thead>
      <tr style="background-color:#2563eb;color:#ffffff;">
        <th style="padding:8px 12px;text-align:left;width:40%;">Detail</th>
        <th style="padding:8px 12px;text-align:left;">Information</th>
      </tr>
    </thead>
    <tbody>
      <!-- Fill 4–6 rows relevant to the insurance type -->
    </tbody>
  </table>

  <!-- SECTION: Facts of the Case -->
  <p style="margin:0 0 8px 0;font-weight:bold;font-size:15px;border-bottom:2px solid #2563eb;padding-bottom:4px;color:#1e3a5f;">
    Facts of the Case
  </p>
  <ol style="margin:0 0 20px 0;padding-left:20px;">
    <li style="margin-bottom:8px;">[Fact 1]</li>
    <li style="margin-bottom:8px;">[Fact 2]</li>
    <!-- Continue as needed -->
  </ol>

  <!-- SECTION: Grounds for Appeal -->
  <p style="margin:0 0 8px 0;font-weight:bold;font-size:15px;border-bottom:2px solid #2563eb;padding-bottom:4px;color:#1e3a5f;">
    Grounds for Appeal
  </p>
  <p style="margin:0 0 12px 0;">
    [Paragraph arguing why the rejection / delay is unjust, citing specific IRDAI regulations
     relevant to this insurance type, e.g. moratorium clause, Regulation 9 of IRDAI
     Protection of Policyholders' Interests Regulations 2017, 15-day resolution mandate,
     IRDAI circular on PED disclosures, etc.]
  </p>

  <!-- SECTION: Prayer -->
  <p style="margin:0 0 8px 0;font-weight:bold;font-size:15px;border-bottom:2px solid #2563eb;padding-bottom:4px;color:#1e3a5f;">
    Prayer
  </p>
  <p style="margin:0 0 6px 0;">In light of the above, I respectfully request:</p>
  <ul style="margin:0 0 20px 0;padding-left:20px;">
    <li style="margin-bottom:6px;">[Demand 1 — e.g. Settle / revoke rejection of claim No. XXX]</li>
    <li style="margin-bottom:6px;">[Demand 2 — e.g. Provide written justification within 7 days]</li>
    <li style="margin-bottom:6px;">[Demand 3 — e.g. Process within 15 days as mandated by IRDAI]</li>
  </ul>

  <!-- Closing -->
  <p style="margin:0 0 12px 0;">
    Please be advised that if this matter is not resolved within <strong>15 days</strong>,
    I will be constrained to escalate this complaint to the Insurance Ombudsman and IRDAI
    Grievance Cell (IGMS portal) as per my rights under the IRDAI (Protection of Policyholders'
    Interests) Regulations.
  </p>

  <p style="margin:0;">Yours faithfully,</p>
  <p style="margin:4px 0 0 0;">[Your Name]</p>

</div>

Now generate the complete email replacing all [placeholders] with real, specific content from the case details provided.
"""

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]

    from .models import AIConfig
    draft_model = AIConfig.get_config().draft_model
    return _call_openrouter(messages, max_tokens=2000, model=draft_model)
