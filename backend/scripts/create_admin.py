# backend/scripts/create_admin.py
import os
import asyncio
import logging
from sqlalchemy import select
from backend.database import AsyncSessionLocal
from backend.models import User
from backend.security.password import hash_password

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

ADMIN_EMAIL = os.getenv("ADMIN_EMAIL")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD")

if not ADMIN_EMAIL or not ADMIN_PASSWORD:
    logger.error("ADMIN_EMAIL and ADMIN_PASSWORD must be provided via environment variables.")
    raise SystemExit("Missing admin credentials in environment")

async def create_admin():
    async with AsyncSessionLocal() as session:
        stmt = select(User).where(User.email == ADMIN_EMAIL)
        res = await session.execute(stmt)
        existing = res.scalar_one_or_none()
        if existing:
            logger.info("Admin already exists: %s", ADMIN_EMAIL)
            return
        hashed = hash_password(ADMIN_PASSWORD)
        admin = User(email=ADMIN_EMAIL, password_hash=hashed, is_admin=True)
        session.add(admin)
        await session.commit()
        logger.info("Admin created successfully: %s", ADMIN_EMAIL)

if __name__ == "__main__":
    asyncio.run(create_admin())