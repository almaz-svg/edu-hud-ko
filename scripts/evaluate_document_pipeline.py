import json
from pathlib import Path
from sklearn.metrics import classification_report, accuracy_score

from app.services.document_classifier_service import DocumentClassifierService

current_dir = Path(__file__).resolve().parent
backend_dir = current_dir.parent

EVAL_DATA_PATH = backend_dir / 'app' / 'data' / 'cv' / 'document_eval.jsonl'

def main():
    # Create sample cv data folder if missing
    (backend_dir / 'app' / 'data' / 'cv').mkdir(parents=True, exist_ok=True)
    
    if not EVAL_DATA_PATH.exists():
        print(f"Eval data not found at {EVAL_DATA_PATH}. Creating a sample dataset for demonstration...")
        sample_data = [
            {"text": "John Doe\nExperience: Software Engineer 5 years\nSkills: Python, React\nEducation: BSc Computer Science", "label": "resume"},
            {"text": "This certificate is awarded to Jane Doe for completion of Python Course. Issued by CodeAcademy.", "label": "certificate"},
            {"text": "Official Transcript. Student: Alice. Grades: A, B, A.", "label": "transcript"},
            {"text": "Passport ID: 123456789. Name: Bob Smith.", "label": "id_like"},
            {"text": "Hello world, this is just a random text string with no specific keywords.", "label": "unknown"},
            {"text": "Резюме. Опыт работы: 3 года. Навыки: Java, Spring.", "label": "resume"},
            {"text": "Сертификат об окончании курсов. Выдан Ивану Иванову.", "label": "certificate"}
        ]
        with open(EVAL_DATA_PATH, 'w', encoding='utf-8') as f:
            for item in sample_data:
                f.write(json.dumps(item) + '\n')

    print(f"Loading eval data from {EVAL_DATA_PATH}...")
    texts = []
    y_true = []
    
    with open(EVAL_DATA_PATH, 'r', encoding='utf-8') as f:
        for line in f:
            if not line.strip(): continue
            data = json.loads(line)
            texts.append(data['text'])
            y_true.append(data['label'])
            
    print(f"Loaded {len(texts)} evaluation samples.")
    
    print("Running evaluation for Document Classifier...")
    y_pred = [DocumentClassifierService.classify(text) for text in texts]
    
    acc = accuracy_score(y_true, y_pred)
    print(f"Document Classification Accuracy: {acc:.4f}\n")
    print(classification_report(y_true, y_pred, zero_division=0))

if __name__ == '__main__':
    main()
