import pytest
from app.services.document_classifier_service import DocumentClassifierService

def test_classify_resume():
    text = "John Doe\nExperience: Software Engineer 5 years\nSkills: Python, React\nEducation: BSc Computer Science"
    assert DocumentClassifierService.classify(text) == 'resume'

def test_classify_certificate():
    text = "This certificate is awarded to Jane Doe for completion of Python Course. Issued by CodeAcademy."
    assert DocumentClassifierService.classify(text) == 'certificate'

def test_classify_unknown():
    text = "Hello world, this is just a random text string with no specific keywords."
    assert DocumentClassifierService.classify(text) == 'unknown'
