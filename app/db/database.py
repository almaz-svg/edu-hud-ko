from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import DeclarativeBase
from app.core.config import settings

# Движок базы данных
db_url = settings.DATABASE_URL

engine = create_async_engine(
    db_url,
    echo=settings.SQL_ECHO,
    pool_pre_ping=True,
    pool_size=settings.DB_POOL_SIZE,
    max_overflow=settings.DB_MAX_OVERFLOW,
    pool_timeout=settings.DB_POOL_TIMEOUT,
    pool_recycle=settings.DB_POOL_RECYCLE,
)

# Фабрика сессий
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False
)

engine_replica = None
AsyncSessionLocalReplica = None

if settings.READ_REPLICA_URL:
    engine_replica = create_async_engine(
        settings.READ_REPLICA_URL,
        echo=settings.SQL_ECHO,
        pool_pre_ping=True,
        pool_size=settings.DB_POOL_SIZE,
        max_overflow=settings.DB_MAX_OVERFLOW,
        pool_timeout=settings.DB_POOL_TIMEOUT,
        pool_recycle=settings.DB_POOL_RECYCLE,
    )
    AsyncSessionLocalReplica = async_sessionmaker(
        bind=engine_replica,
        class_=AsyncSession,
        expire_on_commit=False
    )

# Базовый класс для моделей
class Base(DeclarativeBase):
    pass


# Dependency для получения сессии в эндпоинтах
async def get_db():
    async with AsyncSessionLocal() as session:
        yield session


# Dependency для получения сессии реплики (fallback на мастер)
async def get_readonly_db():
    session_maker = AsyncSessionLocalReplica if AsyncSessionLocalReplica else AsyncSessionLocal
    async with session_maker() as session:
        yield session
