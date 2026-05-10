import json
from pathlib import Path
from sklearn.metrics import classification_report, accuracy_score, precision_recall_fscore_support

from app.services.skill_extraction_service import SkillExtractionService

current_dir = Path(__file__).resolve().parent
backend_dir = current_dir.parent

EVAL_DATA_PATH = backend_dir / 'app' / 'data' / 'nlp' / 'skill_eval.jsonl'

def main():
    if not EVAL_DATA_PATH.exists():
        print(f"Eval data not found at {EVAL_DATA_PATH}. Creating a sample dataset for demonstration...")
        # Create a sample dataset if it doesn't exist
        sample_data = [
            {"text": "Strong experience in Python and Django. Familiar with Docker.", "expected_skills": ["Python", "Django", "Docker"]},
            {"text": "Data Analyst skilled in SQL, Tableau, and Excel.", "expected_skills": ["SQL", "Tableau", "Excel"]},
            {"text": "Frontend developer using React, TypeScript, and HTML.", "expected_skills": ["React", "TypeScript", "HTML"]},
            {"text": "Experienced in Kubernetes and AWS for DevOps.", "expected_skills": ["Kubernetes", "AWS"]},
            {"text": "Product manager with experience in Agile and Scrum.", "expected_skills": ["Agile", "Scrum"]}
        ]
        with open(EVAL_DATA_PATH, 'w', encoding='utf-8') as f:
            for item in sample_data:
                f.write(json.dumps(item) + '\n')

    print(f"Loading eval data from {EVAL_DATA_PATH}...")
    texts = []
    expected_skills_list = []
    
    with open(EVAL_DATA_PATH, 'r', encoding='utf-8') as f:
        for line in f:
            if not line.strip(): continue
            data = json.loads(line)
            texts.append(data['text'])
            expected_skills_list.append([s.lower() for s in data['expected_skills']])
            
    print(f"Loaded {len(texts)} evaluation samples.")
    
    print("Running evaluation...")
    all_true = []
    all_pred = []

    for idx, text in enumerate(texts):
        expected = set(expected_skills_list[idx])
        
        extracted = SkillExtractionService.extract_skills(text)
        predicted = set([item['skill_name'].lower() for item in extracted])
        
        # We need a way to structure this for metrics. 
        # A simple approach is to calculate true positives, false positives, and false negatives per document.
        # Alternatively, we can treat every possible skill as a class (which is huge).
        # Let's use micro-averaging over the sets.
        
        union_skills = expected.union(predicted)
        for skill in union_skills:
            all_true.append(1 if skill in expected else 0)
            all_pred.append(1 if skill in predicted else 0)

    precision, recall, f1, _ = precision_recall_fscore_support(all_true, all_pred, average='binary', zero_division=0)
    
    print(f"Skill Extraction Metrics:")
    print(f"Precision: {precision:.4f}")
    print(f"Recall:    {recall:.4f}")
    print(f"F1-Score:  {f1:.4f}\n")
    
    print("Example predictions:")
    for i in range(min(3, len(texts))):
        print(f"Text: {texts[i][:50]}...")
        print(f"  Expected: {expected_skills_list[i]}")
        extracted = SkillExtractionService.extract_skills(texts[i])
        predicted = [item['skill_name'].lower() for item in extracted]
        print(f"  Predicted: {predicted}\n")

if __name__ == '__main__':
    main()
