from __future__ import annotations

import io
import mimetypes
import re
from pathlib import Path
from typing import Any

from app.core.config import settings
from app.services.resume_analysis_service import ResumeAnalysisService
from app.services.text_normalization_service import TextNormalizationService


class DocumentIngestionService:
    TEXT_EXTENSIONS = {'.txt'}
    PDF_EXTENSIONS = {'.pdf'}
    IMAGE_EXTENSIONS = {'.png', '.jpg', '.jpeg', '.webp'}

    @classmethod
    def parse_resume_file(
        cls,
        *,
        file_data: bytes,
        filename: str,
        content_type: str | None = None,
    ) -> dict[str, Any]:
        if not filename:
            raise ValueError('Filename is required')

        if not file_data:
            raise ValueError('File is empty')

        file_ext = Path(filename).suffix.lower()
        resolved_content_type = content_type or mimetypes.guess_type(filename)[0] or 'application/octet-stream'
        max_size_bytes = settings.AI_OCR_MAX_FILE_MB * 1024 * 1024
        if len(file_data) > max_size_bytes:
            raise ValueError(f'File exceeds limit of {settings.AI_OCR_MAX_FILE_MB} MB')

        if file_ext in cls.TEXT_EXTENSIONS:
            extracted_text = cls._parse_text_file(file_data)
            pages = [{'page_number': 1, 'char_count': len(extracted_text)}]
        elif file_ext in cls.PDF_EXTENSIONS:
            extracted_text, pages = cls._parse_pdf_file(file_data)
            if not extracted_text.strip():
                raise ValueError('PDF does not contain extractable text. OCR phase is not enabled in this iteration.')
        elif file_ext in cls.IMAGE_EXTENSIONS:
            raise ValueError('Image parsing requires OCR and is not enabled in the current iteration.')
        else:
            raise ValueError('Unsupported file type. Supported types: .txt, .pdf')

        normalized_text = TextNormalizationService.normalize_text(extracted_text)
        document_type = cls._detect_document_type(normalized_text)
        detected_fields = cls._detect_fields(normalized_text)
        resume_preview = cls._build_resume_preview(normalized_text, document_type)
        warnings: list[str] = []
        if len(normalized_text.split()) < 30:
            warnings.append('Extracted text is short and may be incomplete.')

        return {
            'document_type': document_type,
            'extracted_text': extracted_text,
            'normalized_text': normalized_text,
            'ocr_used': False,
            'ocr_confidence': None,
            'pages': pages,
            'detected_fields': detected_fields,
            'resume_preview': resume_preview,
            'warnings': warnings,
            'status': 'parsed',
            'mime_type': resolved_content_type,
            'pages_count': len(pages),
        }

    @staticmethod
    def _parse_text_file(file_data: bytes) -> str:
        for encoding in ('utf-8', 'utf-8-sig', 'cp1251', 'latin-1'):
            try:
                return file_data.decode(encoding).strip()
            except UnicodeDecodeError:
                continue
        raise ValueError('Could not decode text file')

    @staticmethod
    def _parse_pdf_file(file_data: bytes) -> tuple[str, list[dict[str, int]]]:
        from pypdf import PdfReader

        reader = PdfReader(io.BytesIO(file_data))
        page_payloads: list[dict[str, int]] = []
        text_parts: list[str] = []
        max_pages = settings.AI_OCR_MAX_PAGES

        if len(reader.pages) > max_pages:
            raise ValueError(f'PDF exceeds page limit of {max_pages}')

        for index, page in enumerate(reader.pages, start=1):
            page_text = (page.extract_text() or '').strip()
            page_payloads.append({'page_number': index, 'char_count': len(page_text)})
            if page_text:
                text_parts.append(page_text)

        return '\n\n'.join(text_parts).strip(), page_payloads

    @staticmethod
    def _detect_document_type(text: str) -> str:
        lowered = text.lower()
        resume_tokens = ['experience', 'skills', 'education', 'опыт', 'навыки', 'образование', 'резюме']
        certificate_tokens = ['certificate', 'certification', 'сертификат', 'issued by', 'completion']
        if any(token in lowered for token in resume_tokens):
            return 'resume'
        if any(token in lowered for token in certificate_tokens):
            return 'certificate'
        return 'unknown'

    @staticmethod
    def _detect_fields(text: str) -> dict[str, Any]:
        lowered = text.lower()
        sections = []
        for section_name, keywords in {
            'experience': ['experience', 'опыт', 'тәжірибе'],
            'education': ['education', 'образование', 'оқу'],
            'skills': ['skills', 'навыки', 'дағдылар'],
            'projects': ['projects', 'проекты', 'жоба'],
        }.items():
            if any(keyword in lowered for keyword in keywords):
                sections.append(section_name)

        email_match = re.search(r'[\w\.-]+@[\w\.-]+\.\w+', text)
        phone_match = re.search(r'(\+?\d[\d\-\(\) ]{7,}\d)', text)
        url_matches = re.findall(r'https?://\S+', text)

        return {
            'sections': sections,
            'email': email_match.group(0) if email_match else None,
            'phone': phone_match.group(1) if phone_match else None,
            'urls': url_matches[:5],
        }

    @staticmethod
    def _build_resume_preview(text: str, document_type: str) -> dict[str, Any] | None:
        if document_type != 'resume':
            return None

        preview = ResumeAnalysisService.analyze_resume_text(
            resume_text=text,
            target_profession='',
            candidate_context=None,
            priority_skills=None,
            language='ru',
        )

        return {
            'role_family': preview.get('role_family'),
            'estimated_level': preview.get('estimated_level'),
            'experience_years': preview.get('experience_years'),
            'skills': preview.get('skills', [])[:6],
            'adjacent_roles': preview.get('adjacent_roles', [])[:3],
            'suspicious_areas': preview.get('suspicious_areas', [])[:4],
            'strength_signals': preview.get('strength_signals', [])[:4],
            'baseline_source': preview.get('baseline_source'),
        }
