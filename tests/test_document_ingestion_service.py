import pytest

from app.core.config import settings
from app.services.document_ingestion_service import DocumentIngestionService


def test_parse_resume_file_supports_txt(monkeypatch):
    monkeypatch.setattr(settings, 'AI_OCR_MAX_FILE_MB', 4)

    payload = DocumentIngestionService.parse_resume_file(
        file_data=b'Python developer with 3 years of experience\nSkills: Python, SQL, Docker\nEducation: BSc\nEmail: test@example.com',
        filename='resume.txt',
        content_type='text/plain',
    )

    assert payload['document_type'] == 'resume'
    assert payload['ocr_used'] is False
    assert payload['detected_fields']['email'] == 'test@example.com'
    assert payload['pages_count'] == 1
    assert payload['resume_preview']['role_family'] == 'Software Engineering'
    assert payload['resume_preview']['estimated_level'] in {'junior', 'middle', 'senior'}
    assert any(skill['name'] == 'Python' for skill in payload['resume_preview']['skills'])

def test_parse_resume_file_rejects_images_when_ocr_disabled(monkeypatch):
    monkeypatch.setattr(settings, 'AI_OCR_ENABLED', False)

    with pytest.raises(ValueError, match='Image parsing requires OCR'):
        DocumentIngestionService.parse_resume_file(
            file_data=b'fake',
            filename='resume.png',
            content_type='image/png',
        )
