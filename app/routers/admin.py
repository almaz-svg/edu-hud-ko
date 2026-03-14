from pathlib import Path
import tempfile

from fastapi import APIRouter, Depends, File, Query, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.db.models import User
from app.dependencies import get_current_user
from scripts.enrich_official_institutions import enrich_institutions_from_websites
from scripts.import_json import import_university_from_json
from scripts.sync_official_institutions import sync_official_sources

router = APIRouter(prefix='/admin', tags=['Admin'])


@router.post('/sync-official-data')
async def sync_official_data(
    include_enrichment: bool = Query(False),
    enrichment_limit: int | None = Query(None, ge=1, le=500),
    force_enrichment: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != 'admin':
        return {'error': 'Доступ запрещен'}

    sync_report = await sync_official_sources(db)
    if not include_enrichment:
        return {'sync': sync_report}

    enrich_report = await enrich_institutions_from_websites(
        db,
        limit=enrichment_limit,
        force=force_enrichment,
    )
    return {
        'sync': sync_report,
        'enrichment': enrich_report,
    }


@router.post('/enrich-official-data')
async def enrich_official_data(
    limit: int | None = Query(None, ge=1, le=500),
    force: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != 'admin':
        return {'error': 'Доступ запрещен'}

    return await enrich_institutions_from_websites(db, limit=limit, force=force)


@router.post('/upload-json')
async def upload_university_json(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != 'admin':
        return {'error': 'Доступ запрещен'}

    with tempfile.NamedTemporaryFile(delete=False, suffix='.json') as tmp:
        content = await file.read()
        tmp.write(content)
        tmp_path = Path(tmp.name)

    try:
        await import_university_from_json(tmp_path, db)
        return {'status': 'success', 'message': f'Файл {file.filename} успешно обработан'}
    except Exception as exc:
        return {'status': 'error', 'message': str(exc)}
    finally:
        tmp_path.unlink()
