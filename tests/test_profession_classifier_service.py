import pytest
from app.services.profession_classifier_service import ProfessionClassifierService

def test_classify_text_ml_baseline():
    text = "Data scientist with expertise in machine learning, Python, and SQL."
    result = ProfessionClassifierService.classify_text(text, extracted_skill_names=["Python", "SQL"])
    
    assert result['classifier_mode'] == 'ml_baseline'
    assert result['predicted_role_family'] == 'Data' # Should be title cased "Data" from ml_baseline since our label is "data"
    assert len(result['top_predictions']) == 3

def test_classify_text_with_target():
    # Target profession matching should still give a result, we test the shape of the dict.
    text = "Full stack developer."
    result = ProfessionClassifierService.classify_text(text, target_profession="Software Engineer")
    
    assert result['classifier_mode'] == 'ml_baseline'
    assert 'Software Engineering' in [p['name'] for p in result['top_predictions']]
