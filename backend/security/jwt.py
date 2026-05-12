# backend/security/jwt.py
import logging
import jwt
from datetime import datetime, timedelta, timezone
from typing import Dict, Any, Optional
from jose import JWTError, jwt
from fastapi import HTTPException, Depends, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from backend.config import settings
from backend.database import get_async_db
from backend.models import User

# ----------- CONFIGURATION -----------
logger = logging.getLogger(__name__)

SECRET_KEY = settings.SECRET_KEY
ALGORITHM = settings.JWT_ALGORITHM
ACCESS_TOKEN_EXPIRE_MINUTES = settings.ACCESS_TOKEN_EXPIRE_MINUTES

# OAuth2 scheme (utilisé par FastAPI pour extraire le token du header Authorization)
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

# ----------- CREATION DU TOKEN -----------

def create_access_token(subject: str, expires_delta: timedelta = timedelta(minutes=15)):
    expire = datetime.utcnow() + expires_delta
    payload = {"sub": subject, "exp": expire, "iat": datetime.utcnow(), "type": "access"}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def create_refresh_token(subject: str, expires_delta: timedelta = timedelta(days=7)):
    expire = datetime.utcnow() + expires_delta
    payload = {"sub": subject, "exp": expire, "iat": datetime.utcnow(), "type": "refresh"}
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(token: str):
     """Vérifie un access_token"""
     payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM]) 
     if payload.get("type") != "access":
         raise Exception("Invalid token type") 
     return payload

def verify_refresh_token(token: str):
    payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    if payload.get("type") != "refresh":
        raise Exception("Invalid token type")
    return payload


# ----------- RECUPERATION DE L'UTILISATEUR COURANT -----------

async def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: AsyncSession = Depends(get_async_db)
) -> User:
    payload = verify_token(token)
    email: str = payload.get("sub")
    if email is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    stmt = select(User).where(User.email == email)
    res = await db.execute(stmt)
    user = res.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")

    return user
