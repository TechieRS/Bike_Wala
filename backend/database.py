"""
Async Database Engine & Session Factory
Uses SQLAlchemy async with aiosqlite driver for SQLite
"""

from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlmodel import SQLModel

from config import settings

engine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,
    future=True,
    # Note: SQLite/aiosqlite does not support pool_size/max_overflow.
    # Connection pooling is handled automatically by the async engine.
)

async_session = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


async def get_session():
    """FastAPI dependency: yields an async database session"""
    async with async_session() as session:
        yield session


async def create_db_and_tables():
    """Create all tables defined in SQLModel metadata"""
    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.create_all)
