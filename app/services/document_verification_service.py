import re
from typing import Any

class DocumentVerificationService:
    @classmethod
    def verify(cls, text: str, document_type: str, ocr_confidence: float | None = None) -> dict[str, Any]:
        """
        Verifies the document based on its type and extracted text.
        Returns a dictionary with status and detected fields.
        """
        fields = cls._extract_fields(text)
        
        status = 'needs_manual_review'
        reasons = []

        if ocr_confidence is not None and ocr_confidence < 0.7:
            reasons.append('Low OCR confidence')
        
        if document_type == 'resume':
            # Check for essential resume sections
            essential_sections = ['experience', 'education', 'skills']
            found_sections = fields.get('sections', [])
            missing = [s for s in essential_sections if s not in found_sections]
            
            if len(missing) == 0:
                status = 'approved'
            elif len(missing) <= 1:
                status = 'needs_manual_review'
                reasons.append(f'Missing some sections: {", ".join(missing)}')
            else:
                status = 'rejected'
                reasons.append(f'Missing core sections: {", ".join(missing)}')
                
        elif document_type == 'certificate':
            # Check for names, dates or general content length
            if len(text.split()) > 10:
                status = 'approved'
            else:
                status = 'needs_manual_review'
                reasons.append('Certificate text is very short')
                
        elif document_type == 'unknown':
            status = 'needs_manual_review'
            reasons.append('Unknown document type')
            
        else:
            status = 'needs_manual_review'
            reasons.append('No auto-approval for this document type yet')
            
        # Overall fallback
        if not text.strip():
            status = 'rejected'
            reasons.append('No text extracted')
            
        # Downgrade if OCR confidence is low
        if status == 'approved' and ocr_confidence is not None and ocr_confidence < 0.7:
            status = 'needs_manual_review'

        return {
            'status': status,
            'fields': fields,
            'reasons': reasons
        }

    @staticmethod
    def _extract_fields(text: str) -> dict[str, Any]:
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
