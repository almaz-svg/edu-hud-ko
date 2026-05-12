import asyncio
from functools import partial
from typing import Any, Dict
from sqlalchemy.ext.asyncio import AsyncSession
from arq.connections import RedisSettings

from app.core.config import settings
from app.db.database import AsyncSessionLocal
from app.db.models import DocumentAIAnalysis
from app.services.document_ingestion_service import DocumentIngestionService
from app.services.challenge_validator_service import ChallengeValidatorService

async def parse_resume_task(
    ctx: Dict[Any, Any],
    user_id: int,
    analysis_id: int,
    file_data: bytes | None,
    filename: str,
    content_type: str,
    file_url: str | None = None
) -> Dict[str, Any]:
    """
    Background task to parse a resume file.
    """
    try:
        if not file_data and file_url:
            file_data = await ChallengeValidatorService._fetch_file_bytes(file_url)

        if not file_data:
            raise ValueError("No file data provided to task.")

        loop = asyncio.get_running_loop()
        func = partial(
            DocumentIngestionService.parse_resume_file,
            file_data=file_data,
            filename=filename,
            content_type=content_type,
        )
        parsed = await loop.run_in_executor(None, func)
        
        async with AsyncSessionLocal() as db:
            analysis = await db.get(DocumentAIAnalysis, analysis_id)
            if analysis:
                analysis.status = parsed['status']
                analysis.mime_type = parsed['mime_type']
                analysis.document_type = parsed['document_type']
                analysis.extracted_text = parsed['extracted_text']
                analysis.normalized_text = parsed['normalized_text']
                analysis.pages_count = parsed['pages_count']
                analysis.ocr_confidence = parsed['ocr_confidence']
                analysis.fields_json = parsed['detected_fields']
                analysis.verification_result_json = {
                    'warnings': parsed['warnings'],
                    'pages': parsed['pages'],
                    'ocr_used': parsed['ocr_used'],
                    'resume_preview': parsed['resume_preview'],
                }
                await db.commit()
                
        return parsed
    except Exception as exc:
        async with AsyncSessionLocal() as db:
            analysis = await db.get(DocumentAIAnalysis, analysis_id)
            if analysis:
                analysis.status = 'error'
                analysis.verification_result_json = {'error': str(exc)}
                await db.commit()
        raise exc


async def validate_challenge_submission_task(
    ctx: Dict[Any, Any],
    submission_id: int
) -> Dict[str, Any]:
    """
    Background task to validate challenge submission via AI Vision or OCR.
    """
    async with AsyncSessionLocal() as db:
        result = await ChallengeValidatorService.validate_submission(submission_id, db)
        return result


async def startup(ctx: Dict[Any, Any]) -> None:
    print("Worker starting up...")

async def shutdown(ctx: Dict[Any, Any]) -> None:
    print("Worker shutting down...")

class WorkerSettings:
    functions = [parse_resume_task, validate_challenge_submission_task]
    redis_settings = RedisSettings.from_dsn(settings.REDIS_URL)
    on_startup = startup
    on_shutdown = shutdown
    max_jobs = 10
