from typing import Any

class DocumentClassifierService:
    @classmethod
    def classify(cls, text: str) -> str:
        """
        Classifies the document type based on its text content.
        Returns one of: resume, certificate, transcript, id_like, unknown.
        """
        lowered = text.lower()
        
        resume_tokens = ['experience', 'skills', 'education', 'опыт', 'навыки', 'образование', 'резюме', 'curriculum vitae']
        certificate_tokens = ['certificate', 'certification', 'сертификат', 'issued by', 'completion', 'удостоверение', 'diploma']
        transcript_tokens = ['transcript', 'academic record', 'grades', 'курсовая', 'оценки', 'выписка', 'транскрипт']
        id_like_tokens = ['passport', 'identity card', 'паспорт', 'удостоверение личности', 'иин']

        # Count matches for each category
        scores = {
            'resume': sum(1 for token in resume_tokens if token in lowered),
            'certificate': sum(1 for token in certificate_tokens if token in lowered),
            'transcript': sum(1 for token in transcript_tokens if token in lowered),
            'id_like': sum(1 for token in id_like_tokens if token in lowered),
        }
        
        # Find the category with the highest score
        best_match = max(scores, key=scores.get) # type: ignore
        
        if scores[best_match] > 0:
            return best_match
            
        return 'unknown'
