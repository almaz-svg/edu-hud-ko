from __future__ import annotations

import io
import mimetypes
import re
from pathlib import Path
from typing import Any

from app.core.config import settings
from app.services.resume_analysis_service import ResumeAnalysisService
from app.services.text_normalization_service import TextNormalizationService
from app.services.ocr_service import OCRService
from app.services.document_classifier_service import DocumentClassifierService
from app.services.document_verification_service import DocumentVerificationService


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

        ocr_used = False
        ocr_confidence = None

        if file_ext in cls.TEXT_EXTENSIONS:
            extracted_text = cls._parse_text_file(file_data)
            pages = [{'page_number': 1, 'char_count': len(extracted_text)}]
        elif file_ext in cls.PDF_EXTENSIONS:
            extracted_text, pages = cls._parse_pdf_file(file_data)
            # Fallback to OCR if enabled and text is empty
            if not extracted_text.strip():
                if settings.AI_OCR_ENABLED:
                    extracted_text, pages, ocr_confidence = OCRService.run_ocr_on_pdf(file_data, settings.AI_OCR_MAX_PAGES)
                    ocr_used = True
                else:
                    raise ValueError('PDF does not contain extractable text. OCR phase is not enabled in this iteration.')
        elif file_ext in cls.IMAGE_EXTENSIONS:
            if settings.AI_OCR_ENABLED:
                extracted_text, pages, ocr_confidence = OCRService.run_ocr_on_image(file_data)
                ocr_used = True
            else:
                raise ValueError('Image parsing requires OCR and is not enabled in the current iteration.')
        else:
            raise ValueError('Unsupported file type. Supported types: .txt, .pdf, .png, .jpg, .jpeg, .webp')

        normalized_text = TextNormalizationService.normalize_text(extracted_text)
        document_type = DocumentClassifierService.classify(normalized_text)
        verification_result = DocumentVerificationService.verify(normalized_text, document_type, ocr_confidence)
        
        detected_fields = verification_result.get('fields', {})
        status = verification_result.get('status', 'parsed')
        warnings = verification_result.get('reasons', [])
        
        if len(normalized_text.split()) < 30:
            warnings.append('Extracted text is short and may be incomplete.')

        resume_preview = cls._build_resume_preview(normalized_text, document_type)

        return {
            'document_type': document_type,
            'extracted_text': extracted_text,
            'normalized_text': normalized_text,
            'ocr_used': ocr_used,
            'ocr_confidence': ocr_confidence,
            'pages': pages,
            'detected_fields': detected_fields,
            'resume_preview': resume_preview,
            'warnings': warnings,
            'status': status,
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
