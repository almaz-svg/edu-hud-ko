import json
import joblib
from pathlib import Path
from sklearn.metrics import classification_report, accuracy_score

current_dir = Path(__file__).resolve().parent
backend_dir = current_dir.parent

EVAL_DATA_PATH = backend_dir / 'app' / 'data' / 'nlp' / 'profession_eval.jsonl'
ARTIFACT_PATH = backend_dir / 'artifacts' / 'nlp' / 'profession_classifier.joblib'

def main():
    if not ARTIFACT_PATH.exists():
        print(f"Model artifact not found at {ARTIFACT_PATH}. Please run train_profession_classifier.py first.")
        return

    print(f"Loading model from {ARTIFACT_PATH}...")
    pipeline = joblib.load(ARTIFACT_PATH)
    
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
    
    print("Running evaluation...")
    y_pred = pipeline.predict(texts)
    
    acc = accuracy_score(y_true, y_pred)
    print(f"Accuracy: {acc:.4f}\n")
    print(classification_report(y_true, y_pred, zero_division=0))

if __name__ == '__main__':
    main()
