"""
Async Database Engine & Session Factory
Uses SQLAlchemy async with aiosqlite driver for SQLite
"""

from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlmodel import SQLModel

from config import settings

_is_sqlite = settings.DATABASE_URL.startswith("sqlite")

_engine_kwargs: dict = {
    "echo": False,
    "future": True,
    "pool_pre_ping": True,  # BUG FIX #15: Test connections before use
}

# PostgreSQL supports pool_size/max_overflow; SQLite does not.
if not _is_sqlite:
    _engine_kwargs.update({
        "pool_size": 20,
        "max_overflow": 10,
        "pool_recycle": 1800,  # Recycle connections every 30 minutes
    })

engine = create_async_engine(settings.DATABASE_URL, **_engine_kwargs)

async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def get_session():
    """FastAPI dependency: yields an async database session"""
    async with async_session() as session:
        yield session


async def create_db_and_tables():
    """Create all tables defined in SQLModel metadata"""
    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.create_all)
