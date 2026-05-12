# backend/database.py
import os
import logging
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base
from sqlalchemy.pool import NullPool
from dotenv import load_dotenv
from backend.config import settings  # ✅ utilise Settings

logger = logging.getLogger(__name__)

# Charger les variables d'environnement
load_dotenv()

DATABASE_URL = settings.DATABASE_URL
if not DATABASE_URL:
    logger.error("DATABASE_URL is not set. Aborting startup.")
    raise RuntimeError("DATABASE_URL environment variable is required")

engine = create_async_engine(
    DATABASE_URL,
    echo=False,
    poolclass=NullPool,
    connect_args={"prepared_statement_cache_size": 500},
)

# ✅ Session asynchrone
async_session = sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)

Base = declarative_base()

# ✅ Dépendance FastAPI
async def get_session() -> AsyncSession:
    async with async_session() as session:
        yield session

# ✅ Alias pour compatibilité avec les anciens imports
get_async_db = get_session
