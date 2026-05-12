import io
import asyncio
from functools import partial
import textwrap
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request
from fastapi.responses import Response
from reportlab.lib.pagesizes import A4  # type: ignore
from reportlab.pdfgen import canvas  # type: ignore
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from arq.jobs import Job

from app.core.config import settings
from app.core.language import normalize_language, pick_text
from app.db.database import get_db
from app.db.models import CareerTestAnswer, CareerTestSession, DocumentAIAnalysis, User
from app.dependencies import get_current_user
from app.schemas.resume_validator import (
    FinalVerdict,
    InterviewAnswerRequest,
    InterviewAnswerResponse,
    ResumeFileParseResponse,
    ResumeTaskResponse,
    ResumeTaskStatusResponse,
    ResumeUploadResponse,
    StartInterviewRequest,
)
from app.services.document_ingestion_service import DocumentIngestionService
from app.services.resume_validator_service import ResumeValidatorService

router = APIRouter(prefix='/resume-validator', tags=['Resume Validator'])


def require_session_owner(session: CareerTestSession | None, current_user: User) -> CareerTestSession:
    if not session:
        raise HTTPException(404, 'Сессия не найдена')
    if not session.user_id or session.user_id != current_user.id:
        raise HTTPException(403, 'Доступ к этой сессии запрещен')
    return session


def require_analysis_owner(analysis: DocumentAIAnalysis | None, current_user: User) -> DocumentAIAnalysis:
    if not analysis:
        raise HTTPException(404, 'Результат анализа не найден')
    if analysis.user_id != current_user.id:
        raise HTTPException(403, 'Доступ к этому анализу запрещен')
    return analysis


@router.post('/parse-file', response_model=ResumeTaskResponse)
async def parse_resume_file(
    request: Request,
    file: Optional[UploadFile] = File(None),
    file_url: Optional[str] = Form(None),
    filename: Optional[str] = Form(None),
    content_type: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not settings.AI_RESUME_FILE_PARSE_ENABLED:
        raise HTTPException(404, 'Endpoint is not enabled')

    if not file and not file_url:
        raise HTTPException(400, 'Either file or file_url must be provided')

    if file:
        file_data = await file.read()
        target_filename = file.filename or ''
        target_content_type = file.content_type or 'application/octet-stream'
    else:
        file_data = None
        target_filename = filename or 'document.pdf'
        target_content_type = content_type or 'application/octet-stream'
        
    # Сначала создаем пустой анализ
    analysis = DocumentAIAnalysis(
        user_id=current_user.id,
        original_filename=target_filename,
        mime_type=target_content_type,
        document_type='unknown',
        status='processing',
        extracted_text='',
    )
    db.add(analysis)
    await db.commit()
    await db.refresh(analysis)

    redis_pool = getattr(request.app.state, 'redis_pool', None)
    if not redis_pool:
        raise HTTPException(500, "Очередь задач недоступна")
        
    job = await redis_pool.enqueue_job(
        'parse_resume_task',
        user_id=current_user.id,
        analysis_id=analysis.id,
        file_data=file_data,
        filename=target_filename,
        content_type=target_content_type,
        file_url=file_url
    )
    
    return {
        'task_id': job.job_id,
        'status': 'processing',
        'analysis_id': analysis.id
    }


@router.get('/tasks/{task_id}', response_model=ResumeTaskStatusResponse)
async def get_task_status(
    request: Request,
    task_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    redis_pool = getattr(request.app.state, 'redis_pool', None)
    if not redis_pool:
        raise HTTPException(500, "Очередь задач недоступна")
        
    job = Job(task_id, redis_pool)
    status = await job.status()
    
    if status == arq.jobs.JobStatus.complete:
        info = await job.info()
        result = await job.result()
        return {
            'task_id': task_id,
            'status': 'complete',
            'analysis': result
        }
    elif status == arq.jobs.JobStatus.in_progress:
        return {
            'task_id': task_id,
            'status': 'processing'
        }
    else:
        return {
            'task_id': task_id,
            'status': 'failed'
        }


@router.post('/start', response_model=ResumeUploadResponse)
async def start_validation_interview(
    request: StartInterviewRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    resume_text = (request.resume_text or '').strip()
    if request.analysis_id is not None:
        analysis = require_analysis_owner(await db.get(DocumentAIAnalysis, request.analysis_id), current_user)
        resume_text = (analysis.normalized_text or analysis.extracted_text or '').strip()

    if not resume_text:
        raise HTTPException(400, 'Текст резюме обязателен')

    language = normalize_language(request.language)
    result = await ResumeValidatorService.start_interview(
        resume_text=resume_text,
        target_profession=request.target_profession,
        difficulty=request.difficulty,
        user_id=current_user.id,
        db=db,
        candidate_context=request.candidate_context,
        priority_skills=request.priority_skills,
        language=language,
    )

    return {
        'session_id': result['session_id'],
        'parsed_resume': result['parsed_resume'],
        'suspicious_areas': result['parsed_resume'].get('suspicious_areas', []),
        'target_profession': request.target_profession,
        'difficulty': request.difficulty,
        'first_question': result['first_question'],
        'total_questions': result['total_questions'],
    }


@router.post('/answer', response_model=InterviewAnswerResponse)
async def submit_interview_answer(
    request: InterviewAnswerRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = require_session_owner(await db.get(CareerTestSession, request.session_id), current_user)
    if session.is_completed:
        raise HTTPException(404, 'Сессия не найдена или завершена')

    session_language = normalize_language((session.result_json or {}).get('language'))
    questions = session.result_json.get('questions', [])
    current_q = next((question for question in questions if question['id'] == request.question_id), None)
    if not current_q:
        raise HTTPException(400, 'Неверный ID вопроса')

    evaluation = await ResumeValidatorService.evaluate_answer(
        question=current_q['text'],
        answer=request.answer_text,
        expected_keywords=current_q.get('expected_keywords', []),
        time_taken=request.time_taken_seconds,
        time_limit=current_q['time_limit'],
        language=session_language,
    )

    db.add(CareerTestAnswer(session_id=session.id, question_number=session.current_step, question_text=current_q['text'], answer_text=request.answer_text))

    session_data = dict(session.result_json) if session.result_json else {}
    session_data.setdefault('interview_results', []).append({
        'question_id': request.question_id,
        'score': evaluation['score'],
        'is_correct': evaluation['is_correct'],
        'feedback': evaluation['feedback'],
        'time_taken': request.time_taken_seconds,
    })
    session.result_json = session_data
    session.current_step += 1

    if session.current_step > len(questions):
        session.is_completed = True
        await db.commit()

        verdict = await ResumeValidatorService.generate_final_verdict(
            session_id=session.id,
            target_profession=session.result_json['target_profession'],
            parsed_resume=session.result_json['parsed_resume'],
            interview_results=session.result_json['interview_results'],
            db=db,
            language=session_language,
        )

        session_data = dict(session.result_json)
        session_data['final_verdict'] = verdict
        session.result_json = session_data
        await db.commit()

        return {
            'is_correct': evaluation['is_correct'],
            'confidence_score': evaluation['score'],
            'feedback': evaluation['feedback'],
            'next_question': None,
            'is_interview_complete': True,
        }

    await db.commit()
    next_q = questions[session.current_step - 1]
    return {
        'is_correct': evaluation['is_correct'],
        'confidence_score': evaluation['score'],
        'feedback': evaluation['feedback'],
        'next_question': {
            'question_id': next_q['id'],
            'question_text': next_q['text'],
            'time_limit_seconds': next_q['time_limit'],
            'category': next_q['category'],
        },
        'is_interview_complete': False,
    }


@router.get('/verdict/{session_id}', response_model=FinalVerdict)
async def get_final_verdict(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = require_session_owner(await db.get(CareerTestSession, session_id), current_user)
    if not session.is_completed:
        raise HTTPException(400, 'Интервью еще не завершено')

    verdict = session.result_json.get('final_verdict')
    if not verdict:
        raise HTTPException(500, 'Вердикт не был сгенерирован')

    return {
        'session_id': session.id,
        'readiness_score': verdict['readiness_score'],
        'target_profession': session.result_json['target_profession'],
        'verified_skills': [
            {
                'skill_name': skill['name'],
                'claimed_level': skill.get('level', 'unknown'),
                'verified_level': skill.get('level', 'unknown'),
                'is_confirmed': skill.get('level') == 'confirmed',
                'evidence': skill.get('evidence', ''),
            }
            for skill in verdict.get('verified_skills', [])
        ],
        'unverified_skills': [gap['skill'] for gap in verdict.get('gaps', [])],
        'roadmap': verdict.get('roadmap', []),
        'recommended_courses': verdict.get('recommended_courses', []),
        'estimated_time_to_ready': verdict.get('time_to_ready', 'Not defined'),
        'overall_assessment': verdict.get('overall_feedback', ''),
    }


@router.get('/history')
async def get_user_validation_history(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    stmt = select(CareerTestSession).where(CareerTestSession.user_id == current_user.id).where(CareerTestSession.is_completed == True).order_by(CareerTestSession.created_at.desc())
    result = await db.execute(stmt)
    sessions = result.scalars().all()

    history = []
    for session in sessions:
        verdict = session.result_json.get('final_verdict', {})
        history.append({
            'session_id': session.id,
            'date': session.created_at.isoformat() if session.created_at else None,
            'created_at': session.created_at.isoformat() if session.created_at else None,
            'profession': session.result_json.get('target_profession', 'Unknown'),
            'target_profession': session.result_json.get('target_profession', 'Unknown'),
            'readiness_score': verdict.get('readiness_score', 0),
            'difficulty': session.difficulty,
            'verified_skills': verdict.get('verified_skills', []),
        })

    return {'history': history}


@router.get('/export/{session_id}')
async def export_results_pdf(
    session_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = require_session_owner(await db.get(CareerTestSession, session_id), current_user)
    if not session.is_completed:
        raise HTTPException(404, 'Результаты не найдены или интервью не завершено')

    verdict = session.result_json.get('final_verdict')
    if not verdict:
        raise HTTPException(400, 'Вердикт еще не сформирован')

    language = normalize_language((session.result_json or {}).get('language'))
    title = pick_text(language, 'Отчет валидатора карьеры', 'Мансап валидаторы есебі', 'Career Validator Report')
    role_label = pick_text(language, 'Целевая роль', 'Мақсатты рөл', 'Target role')
    score_label = pick_text(language, 'Оценка готовности', 'Дайындық бағасы', 'Readiness score')
    overall_label = pick_text(language, 'Общая оценка', 'Жалпы бағалау', 'Overall assessment')
    verified_label = pick_text(language, 'Подтвержденные навыки', 'Расталған дағдылар', 'Verified skills')

    buffer = io.BytesIO()
    pdf = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    pdf.setFont('Helvetica-Bold', 20)
    pdf.drawString(50, height - 50, f'{title} #{session_id}')

    pdf.setFont('Helvetica', 12)
    y = height - 100
    lines = [
        f"{role_label}: {session.result_json.get('target_profession', 'Unknown')}",
        f"{score_label}: {verdict.get('readiness_score', 0)}%",
        f'{overall_label}:',
    ]
    lines.extend(textwrap.wrap(verdict.get('overall_feedback', 'No feedback'), width=80))
    lines.append('')
    lines.append(f'{verified_label}:')
    for skill in verdict.get('verified_skills', []):
        lines.append(f"- {skill.get('name', 'Skill')} ({skill.get('level', 'Unknown')})")

    for line in lines:
        if y < 50:
            pdf.showPage()
            pdf.setFont('Helvetica', 12)
            y = height - 50
        pdf.drawString(50, y, line[:110])
        y -= 18

    pdf.save()
    buffer.seek(0)
    return Response(content=buffer.getvalue(), media_type='application/pdf', headers={'Content-Disposition': f'attachment; filename=career-validator-{session_id}.pdf'})
