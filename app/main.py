import asyncio
import os
import sys

import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi_cache import FastAPICache
from fastapi_cache.backends.redis import RedisBackend
from redis import asyncio as aioredis

if sys.platform == 'win32':
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

from app.db.database import AsyncSessionLocal
from app.routers import admin, ai, analytics, auth, career, catalog, files, gamification, graduate_analytics, resume_validator, skill_tree, universities
from app.routers.favorites import router as favorites_router
from app.services.admin_bootstrap_service import bootstrap_super_admin
from app.services.analytics_service import AnalyticsService
from scripts.enrich_official_institutions import enrich_institutions_from_websites
from scripts.sync_official_institutions import sync_official_sources

refresh_task = None

app = FastAPI(
    title='EduHub Ecosystem API',
    description='Комплексная платформа для каталогизации университетов Казахстана',
    version='2.0.0',
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://frontend:5173',
        'https://university-data-hub-front.vercel.app',
        'https://university-data-hub-front.vercel.app/',
    ],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

os.makedirs('uploads', exist_ok=True)
app.mount('/uploads', StaticFiles(directory='uploads'), name='uploads')

app.include_router(auth.router)
app.include_router(universities.router)
app.include_router(admin.router)
app.include_router(ai.router)
app.include_router(analytics.router)
app.include_router(graduate_analytics.router)
app.include_router(catalog.router)
app.include_router(favorites_router)
app.include_router(career.router)
app.include_router(resume_validator.router)
app.include_router(skill_tree.router)
app.include_router(gamification.router)
app.include_router(files.router)


async def _refresh_loop() -> None:
    interval_minutes = max(15, int(os.getenv('AUTO_SYNC_INTERVAL_MINUTES', '360')))
    auto_sync_enabled = os.getenv('AUTO_SYNC_ENABLED', 'false').lower() == 'true'
    auto_enrich_enabled = os.getenv('AUTO_ENRICH_ENABLED', 'false').lower() == 'true'
    enrich_limit_raw = os.getenv('AUTO_ENRICH_LIMIT', '').strip()
    enrich_limit = int(enrich_limit_raw) if enrich_limit_raw.isdigit() else None
    force_enrichment = os.getenv('AUTO_ENRICH_FORCE', 'false').lower() == 'true'

    while True:
        try:
            async with AsyncSessionLocal() as db:
                if auto_sync_enabled:
                    await sync_official_sources(db)
                if auto_enrich_enabled:
                    await enrich_institutions_from_websites(
                        db,
                        limit=enrich_limit,
                        force=force_enrichment,
                    )
        except Exception as exc:
            print(f'AUTO REFRESH ERROR: {exc}')

        await asyncio.sleep(interval_minutes * 60)


from fastapi_cache import FastAPICache
from fastapi_cache.backends.redis import RedisBackend
from redis import asyncio as aioredis
from arq import create_pool
from arq.connections import RedisSettings
from app.core.config import settings

@app.on_event('startup')
async def startup_tasks() -> None:
    global refresh_task

    try:
        redis = aioredis.from_url(settings.REDIS_URL, encoding="utf8", decode_responses=True)
        FastAPICache.init(RedisBackend(redis), prefix="fastapi-cache")
        print(f"Redis Cache initialized at {settings.REDIS_URL}")
    except Exception as exc:
        print(f"Redis Cache initialization failed: {exc}")

    try:
        app.state.redis_pool = await create_pool(RedisSettings.from_dsn(settings.REDIS_URL))
        print("ARQ Redis pool initialized")
    except Exception as exc:
        print(f"ARQ Redis pool initialization failed: {exc}")

    try:
        async with AsyncSessionLocal() as db:
            bootstrap_report = await bootstrap_super_admin(db)
            print(f'SUPER ADMIN BOOTSTRAP: {bootstrap_report}')
    except Exception as exc:
        print(f'SUPER ADMIN BOOTSTRAP ERROR: {exc}')

    try:
        async with AsyncSessionLocal() as db:
            analytics_bootstrap_report = await AnalyticsService.bootstrap_dataset_if_needed(db)
            print(f'ANALYTICS DATA BOOTSTRAP: {analytics_bootstrap_report}')
    except Exception as exc:
        print(f'ANALYTICS DATA BOOTSTRAP ERROR: {exc}')

    auto_sync_enabled = os.getenv('AUTO_SYNC_ENABLED', 'false').lower() == 'true'
    auto_enrich_enabled = os.getenv('AUTO_ENRICH_ENABLED', 'false').lower() == 'true'
    if auto_sync_enabled or auto_enrich_enabled:
        refresh_task = asyncio.create_task(_refresh_loop())


@app.on_event('shutdown')
async def shutdown_refresh() -> None:
    global refresh_task
    if refresh_task:
        refresh_task.cancel()
        refresh_task = None


@app.get('/')
async def root():
    return {
        'status': 'ok',
        'message': 'EduHub Ecosystem API v2.0',
        'features': [
            'AI-powered recommendations',
            'Advanced catalog filtering',
            'Smart comparison',
            'Favorites system',
            'Official registry sync',
            'Official website enrichment',
            'Environment-driven super admin bootstrap',
        ],
        'docs': '/docs',
    }


@app.get('/health')
async def health_check():
    return {'status': 'healthy', 'version': '2.0.0'}


if __name__ == '__main__':
    if sys.platform == 'win32':
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

    uvicorn.run('app.main:app', host='0.0.0.0', port=8080, reload=True)
