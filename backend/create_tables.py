# backend/create_tables.py
import asyncio
from backend.database import engine, Base
from backend.models import User, Transaction, AuditLog

async def create_all_tables():
    async with engine.begin() as conn:
        # Supprime les tables existantes et recrée (optionnel)
        # await conn.run_sync(Base.metadata.drop_all)
        
        # Crée toutes les tables définies dans models.py
        await conn.run_sync(Base.metadata.create_all)

    print("✅ Tables créées avec succès !")

if __name__ == "__main__":
    asyncio.run(create_all_tables())
