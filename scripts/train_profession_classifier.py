import json
import os
import joblib
from pathlib import Path
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

current_dir = Path(__file__).resolve().parent
backend_dir = current_dir.parent

TRAIN_DATA_PATH = backend_dir / 'app' / 'data' / 'nlp' / 'profession_train.jsonl'
ARTIFACT_DIR = backend_dir / 'artifacts' / 'nlp'
ARTIFACT_PATH = ARTIFACT_DIR / 'profession_classifier.joblib'

def main():
    print(f"Loading training data from {TRAIN_DATA_PATH}...")
    texts = []
    labels = []
    
    with open(TRAIN_DATA_PATH, 'r', encoding='utf-8') as f:
        for line in f:
            if not line.strip(): continue
            data = json.loads(line)
            texts.append(data['text'])
            labels.append(data['label'])
            
    print(f"Loaded {len(texts)} training samples.")
    
    print("Training model (TF-IDF + LogisticRegression)...")
    pipeline = Pipeline([
        ('tfidf', TfidfVectorizer(max_features=5000, ngram_range=(1, 2))),
        ('clf', LogisticRegression(random_state=42, class_weight='balanced'))
    ])
    
    pipeline.fit(texts, labels)
    
    print(f"Ensuring artifact directory exists: {ARTIFACT_DIR}")
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    
    print(f"Saving model to {ARTIFACT_PATH}...")
    joblib.dump(pipeline, ARTIFACT_PATH)
    print("Training complete.")

if __name__ == '__main__':
    main()
