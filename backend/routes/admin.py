# backend/routes/admin.py
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import delete
from backend.database import get_async_db
from backend.models import Transaction
from backend.workers.redis_ws import manager
from backend.security.jwt import create_access_token, get_current_user
from backend.security.password import hash_password
from backend.models import User
from sqlalchemy import select

router = APIRouter(prefix="/admin", tags=["admin"])

@router.delete("/transactions/clear")
async def clear_data(db: AsyncSession = Depends(get_async_db)):
    await db.execute(delete(Transaction))
    await db.commit()
    await manager.broadcast_to_redis({"type": "CLEAR_DATA"})
    return {"status": "purged"}

@router.post("/create-admin")
async def create_admin(email: str, password: str, db: AsyncSession = Depends(get_async_db)):
    stmt = select(User).where(User.email == email)
    res = await db.execute(stmt)
    existing = res.scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Admin exists")
    user = User(email=email, password_hash=hash_password(password), is_admin=True)
    db.add(user)
    await db.commit()
    return {"status": "created"}


@router.get("/dashboard")
async def admin_dashboard(current_user: User = Depends(get_current_user)):
    if not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Accès refusé")
    return {"message": "Bienvenue Admin", "email": current_user.email}
