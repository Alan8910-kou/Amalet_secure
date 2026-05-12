import asyncio
from sqlalchemy import select
from backend.database import AsyncSessionLocal
from backend.models import User
from backend.security.password import hash_password

async def main():
    async with AsyncSessionLocal() as db:
        email = "amaletalan@gmail.com"
        new_password = "julienoelle8910"

        stmt = select(User).where(User.email == email)
        res = await db.execute(stmt)
        user = res.scalar_one_or_none()

        if not user:
            print("Utilisateur introuvable")
            return

        # Générer le hash bcrypt
        hashed_pw = hash_password(new_password)
        user.password_hash = hashed_pw

        # Sauvegarder en base
        db.add(user)
        await db.commit()
        await db.refresh(user)

        print(f"Mot de passe mis à jour pour {user.email}")

if __name__ == "__main__":
    asyncio.run(main())
