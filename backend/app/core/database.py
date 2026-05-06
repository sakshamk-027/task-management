import logging
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings

logger = logging.getLogger(__name__)


def get_database_url() -> str:
    """Return the database URL with the asyncpg driver applied.

    Accepts plain `postgresql://` or `postgres://` URLs (handy for hosted
    providers that set DATABASE_URL that way) and rewrites them to
    `postgresql+asyncpg://` so SQLAlchemy uses the async driver.
    """
    if not settings.DATABASE_URL:
        raise ValueError(
            "DATABASE_URL is required. Set it in backend/.env (e.g. "
            "postgresql+asyncpg://postgres:postgres@localhost:5432/stride)"
        )

    url = settings.DATABASE_URL
    if url.startswith("postgresql://"):
        url = url.replace("postgresql://", "postgresql+asyncpg://", 1)
    elif url.startswith("postgres://"):
        url = url.replace("postgres://", "postgresql+asyncpg://", 1)
    return url


DATABASE_URL = get_database_url()

engine = create_async_engine(
    DATABASE_URL,
    echo=False,
    future=True,
    pool_pre_ping=True,
    pool_recycle=-1 if settings.is_local else 3600,
    pool_size=5 if settings.is_local else 10,
    max_overflow=10 if settings.is_local else 20,
    pool_timeout=30,
    connect_args={
        "timeout": 10,
        "server_settings": {"application_name": "stride-api"},
    },
)

AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
