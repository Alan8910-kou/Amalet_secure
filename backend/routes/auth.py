# backend/routes/auth.py
import io
import logging
import pyotp
import qrcode

from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from backend.database import get_async_db
from backend.models import User
from backend.security.jwt import create_access_token, create_refresh_token, verify_refresh_token
from backend.security.password import verify_password, hash_password
from sqlalchemy.future import select

# ----------- CONFIG -----------
logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["auth"])

# ----------- MODELES Pydantic -----------
class LoginRequest(BaseModel):
    email: str
    password: str

class UserCreate(BaseModel):
    email: str
    password: str

class AdminCreate(BaseModel):
    email: str
    password: str

# ----------- LOGIN -----------
@router.post("/login")
async def login(data: LoginRequest, db: AsyncSession = Depends(get_async_db)):
    # ✅ Bypass spécial pour la démo Locust
    if data.email == "demo" and data.password == "secret":
        return {
            "access_token": "demo_token",
            "refresh_token": "demo_refresh",
            "token_type": "bearer"
        }

    # 🔒 Authentification normale
    stmt = select(User).where(User.email == data.email)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials"
        )

    access_token = create_access_token(user.email)
    refresh_token = create_refresh_token(user.email)

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer"
    }

@router.post("/refresh")
async def refresh(refresh_token: str):
    try:
        payload = verify_refresh_token(refresh_token)
        new_access_token = create_access_token(payload["sub"])
        return {"access_token": new_access_token, "token_type": "bearer"}
    except Exception:
        raise HTTPException(status_code=401, detail="Refresh token invalide ou expiré")

# ----------- CURRENT USER -----------
async def get_current_user(request: Request, db: AsyncSession = Depends(get_async_db)):
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing auth token"
        )

    token = auth_header.split(" ", 1)[1]
    try:
        payload = verify_token(token)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )

    email = payload.get("sub")
    stmt = select(User).where(User.email == email)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found"
        )

    return user

# ----------- MFA SETUP -----------
@router.get("/setup")
async def setup_otp(current_user: User = Depends(get_current_user), db: AsyncSession = Depends(get_async_db)):
    if not current_user.mfa_secret:
        secret = pyotp.random_base32()
        current_user.mfa_secret = secret
        db.add(current_user)
        await db.commit()
        await db.refresh(current_user)
    else:
        secret = current_user.mfa_secret

    totp = pyotp.TOTP(secret)
    uri = totp.provisioning_uri(name=current_user.email, issuer_name="Amalet")
    img = qrcode.make(uri)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return StreamingResponse(buf, media_type="image/png")

# ----------- MFA VERIFY -----------
@router.post("/verify")
async def verify_code(code: str, current_user: User = Depends(get_current_user)):
    if not current_user.mfa_secret:
        raise HTTPException(status_code=400, detail="MFA not configured")

    totp = pyotp.TOTP(current_user.mfa_secret)
    if not totp.verify(code):
        raise HTTPException(status_code=400, detail="Invalid or expired code")

    return {"status": "success"}

# ----------- REGISTER NEW USER -----------
@router.post("/register")
async def register(user: UserCreate, db: AsyncSession = Depends(get_async_db)):
    stmt = select(User).where(User.email == user.email)
    res = await db.execute(stmt)
    existing_user = res.scalar_one_or_none()
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")

    hashed_pw = hash_password(user.password)
    new_user = User(email=user.email, password_hash=hashed_pw)
    db.add(new_user)
    await db.commit()
    await db.refresh(new_user)

    return {"status": "success", "email": new_user.email}

# ----------- REGISTER ADMIN USER -----------
@router.post("/register_admin")
async def register_admin(admin: AdminCreate, db: AsyncSession = Depends(get_async_db)):
    stmt = select(User).where(User.email == admin.email)
    res = await db.execute(stmt)
    existing_user = res.scalar_one_or_none()
    if existing_user:
        raise HTTPException(status_code=400, detail="Admin already exists")

    hashed_pw = hash_password(admin.password)
    admin_user = User(email=admin.email, password_hash=hashed_pw, is_admin=True)
    db.add(admin_user)
    await db.commit()
    await db.refresh(admin_user)

    token = create_access_token({"sub": admin_user.email})
    return {
        "status": "success",
        "email": admin_user.email,
        "is_admin": admin_user.is_admin,
        "access_token": token
    }
