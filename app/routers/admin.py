from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession
from pathlib import Path
import tempfile

from app.db.database import get_db
from app.dependencies import get_current_user
from app.db.models import User
from scripts.import_json import import_university_from_json
from scripts.sync_official_institutions import sync_official_sources

router = APIRouter(prefix='/admin', tags=['Admin'])


@router.post('/sync-official-data')
async def sync_official_data(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != 'admin':
        return {'error': 'Доступ запрещен'}

    return await sync_official_sources(db)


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
