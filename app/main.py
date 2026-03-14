# app/main.py
import os
import uvicorn
import sys
import asyncio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

from app.routers import auth, universities, admin, ai, catalog, career, resume_validator, skill_tree, gamification, files
from app.db.database import AsyncSessionLocal
from scripts.sync_official_institutions import sync_official_sources
from app.routers.favorites import router as favorites_router

sync_task = None

app = FastAPI(
    title="University DataHub API",
    description="РљРѕРјРїР»РµРєСЃРЅР°СЏ РїР»Р°С‚С„РѕСЂРјР° РґР»СЏ РєР°С‚Р°Р»РѕРіРёР·Р°С†РёРё СѓРЅРёРІРµСЂСЃРёС‚РµС‚РѕРІ РљР°Р·Р°С…СЃС‚Р°РЅР°",
    version="2.0.0"
)

# CORS РЅР°СЃС‚СЂРѕР№РєРё
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://frontend:5173",
        "https://university-data-hub-front.vercel.app",
        "https://university-data-hub-front.vercel.app/",

        # Р—РІРµР·РґРѕС‡РєСѓ Р»СѓС‡С€Рµ СѓР±СЂР°С‚СЊ, РµСЃР»Рё РёСЃРїРѕР»СЊР·СѓРµС‚Рµ credentials=True
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# РЎРѕР·РґР°РµРј РїР°РїРєСѓ uploads, РµСЃР»Рё РµС‘ РЅРµС‚
if not os.path.exists("uploads"):
    os.makedirs("uploads")
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# РџРѕРґРєР»СЋС‡Р°РµРј СЂРѕСѓС‚РµСЂС‹
app.include_router(auth.router)
app.include_router(universities.router)
app.include_router(admin.router)
app.include_router(ai.router)
app.include_router(catalog.router)
app.include_router(favorites_router) 
app.include_router(career.router) 
app.include_router(resume_validator.router)
app.include_router(skill_tree.router)
app.include_router(gamification.router)
app.include_router(files.router)


async def _sync_loop():
    interval_minutes = max(15, int(os.getenv('AUTO_SYNC_INTERVAL_MINUTES', '360')))
    while True:
        try:
            async with AsyncSessionLocal() as db:
                await sync_official_sources(db)
        except Exception as exc:
            print(f'AUTO SYNC ERROR: {exc}')
        await asyncio.sleep(interval_minutes * 60)


@app.on_event('startup')
async def startup_sync():
    global sync_task
    if os.getenv('AUTO_SYNC_ENABLED', 'false').lower() == 'true':
        sync_task = asyncio.create_task(_sync_loop())


@app.on_event('shutdown')
async def shutdown_sync():
    global sync_task
    if sync_task:
        sync_task.cancel()
        sync_task = None

@app.get("/")
async def root():
    return {
        "status": "ok",
        "message": "University DataHub API v2.0",
        "features": [
            "AI-powered recommendations",
            "Advanced catalog filtering",
            "Smart comparison",
            "Favorites system",
            "Web search integration"
        ],
        "docs": "/docs"
    }

@app.get("/health")
async def health_check():
    return {"status": "healthy", "version": "2.0.0"}

if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

    uvicorn.run("app.main:app", host="0.0.0.0", port=8080, reload=True)


