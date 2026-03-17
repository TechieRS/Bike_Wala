"""
Async Database Engine & Session Factory
Uses SQLAlchemy async with asyncpg driver
"""

from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlmodel import SQLModel

from config import settings

# BUG FIX #14: Add connection pooling configuration for better performance
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=False,
    future=True,
    # Connection pooling for async SQLite (if using asyncpg, tune these values)
    pool_size=5,  # Number of connections to keep open
    max_overflow=10,  # Additional connections above pool_size
    pool_pre_ping=True,  # Verify connection is alive before using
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
