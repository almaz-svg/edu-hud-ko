import time
import asyncio
import io
import os
from statistics import mean, median

from app.services.document_ingestion_service import DocumentIngestionService
from app.services.profession_classifier_service import ProfessionClassifierService
from app.services.skill_extraction_service import SkillExtractionService
from app.core.config import settings

def benchmark_function(name: str, func, *args, iterations=10, **kwargs):
    times = []
    
    # warmup
    for _ in range(2):
        if asyncio.iscoroutinefunction(func):
            asyncio.run(func(*args, **kwargs))
        else:
            func(*args, **kwargs)
            
    # benchmark
    for _ in range(iterations):
        start = time.perf_counter()
        if asyncio.iscoroutinefunction(func):
            asyncio.run(func(*args, **kwargs))
        else:
            func(*args, **kwargs)
        times.append((time.perf_counter() - start) * 1000) # ms
        
    print(f"[{name}] Iterations: {iterations}")
    print(f"  Avg Latency: {mean(times):.2f} ms")
    print(f"  Min Latency: {min(times):.2f} ms")
    print(f"  Max Latency: {max(times):.2f} ms")
    print(f"  Median Latency: {median(times):.2f} ms")
    print("-" * 40)

def main():
    print("Starting CPU/Latency Benchmark...")

    
    text_data = b"Experienced Data Scientist with 5 years of Python, SQL, and Machine Learning. Previous role: Data Analyst."
    
    benchmark_function(
        "SkillExtractionService.extract_skills",
        SkillExtractionService.extract_skills,
        text_data.decode('utf-8'),
        iterations=50
    )
    
    benchmark_function(
        "ProfessionClassifierService.classify_text",
        ProfessionClassifierService.classify_text,
        text_data.decode('utf-8'),
        extracted_skill_names=["Python", "SQL", "Machine Learning"],
        iterations=50
    )
    
    benchmark_function(
        "DocumentIngestionService.parse_resume_file (TXT)",
        DocumentIngestionService.parse_resume_file,
        file_data=text_data,
        filename="resume.txt",
        iterations=20
    )
    
    # Generate a dummy PDF using reportlab for PDF parsing benchmark
    from reportlab.pdfgen import canvas
    pdf_buffer = io.BytesIO()
    c = canvas.Canvas(pdf_buffer)
    c.drawString(100, 750, "Experienced Data Scientist with 5 years of Python, SQL, and Machine Learning. Previous role: Data Analyst.")
    c.save()
    pdf_data = pdf_buffer.getvalue()
    
    benchmark_function(
        "DocumentIngestionService.parse_resume_file (PDF pypdf)",
        DocumentIngestionService.parse_resume_file,
        file_data=pdf_data,
        filename="resume.pdf",
        iterations=10
    )
    
    print("Benchmark complete.")

if __name__ == '__main__':
    main()
