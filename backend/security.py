# --- Librairies standard ---
import os
import io
import json
import asyncio
import hashlib
import random
from datetime import datetime, timedelta

# --- Librairies tierces ---
import numpy as np
import pandas as pd
import xgboost as xgb
from xgboost import XGBClassifier, XGBRegressor
from cryptography.fernet import Fernet
import pyotp
from jose import jwt, JWTError
from dotenv import load_dotenv
from redis import asyncio as aioredis
from passlib.context import CryptContext
from sqlalchemy import select, insert, func
from sqlalchemy.ext.asyncio import AsyncSession

# --- Backend interne ---
from backend.models import Transaction, AuditLog
from backend.config import FRAUD_THRESHOLD, HIGH_RISK_COUNTRIES, MAX_TRANSACTIONS_RAPIDES, PROFILE_MULTIPLIER, ACCOUNT_RECENT_DAYS, HIGH_AMOUNT_THRESHOLD

# Charger les variables d'environnement
load_dotenv()

# --- 1. Gestion des clés de chiffrement ---
def ensure_valid_key():
    env_path = os.path.join(os.path.dirname(__file__), "..", ".env")
    key = os.getenv("ENCRYPTION_KEY")
    try:
        if not key:
            raise ValueError("Missing key")
        Fernet(key)
    except Exception:
        new_key = Fernet.generate_key().decode()
        print("⚠️ Clé invalide ou absente. Nouvelle clé générée.")
        if os.path.exists(env_path):
            with open(env_path, "r") as f:
                lines = f.readlines()
        else:
            lines = []
        updated = False
        for i, line in enumerate(lines):
            if line.startswith("ENCRYPTION_KEY="):
                lines[i] = f"ENCRYPTION_KEY={new_key}\n"
                updated = True
                break
        if not updated:
            lines.append(f"ENCRYPTION_KEY={new_key}\n")
        with open(env_path, "w") as f:
            f.writelines(lines)
        key = new_key
    return key

ENCRYPTION_KEY = ensure_valid_key()
cipher_suite = Fernet(ENCRYPTION_KEY.encode() if isinstance(ENCRYPTION_KEY, str) else ENCRYPTION_KEY)

# --- 2. Sécurité JWT & mots de passe ---
SECRET_KEY = os.getenv("SECRET_KEY", "AMALET_SYSTEM_KEY_2026_PROD")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 600
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

# --- 3. Fonctions utilitaires ---
def encrypt_val(value: str) -> str:
    return cipher_suite.encrypt(value.encode()).decode()

def decrypt_val(token: str) -> str:
    try:
        return cipher_suite.decrypt(token.encode()).decode()
    except Exception:
        return "ERROR_DECRYPT"

def verify_mfa_code(user_secret: str, code: str) -> bool:
    totp = pyotp.TOTP(user_secret)
    return totp.verify(code)

def anonymize_id(id_str: str) -> str:
    return hashlib.sha256(id_str.encode()).hexdigest()[:16]

def get_coords(pays: str) -> dict:
    coords_map = {
        "FR": {"lat": 48.8566, "lon": 2.3522},
        "US": {"lat": 40.7128, "lon": -74.0060},
        "GA": {"lat": 0.4162, "lon": 9.4673},
    }
    return coords_map.get(pays.upper(), {"lat": 0.0, "lon": 0.0})

# --- 4. IA : chargement et prédiction ---
def load_model_safe(model_path: str):
    try:
        clf = XGBClassifier()
        clf.load_model(model_path)
        return clf
    except Exception:
        booster = xgb.Booster()
        booster.load_model(model_path)
        return booster

def predict_safe(model, X):
    if isinstance(model, (XGBClassifier, XGBRegressor)):
        return model.predict(X)
    elif isinstance(model, xgb.Booster):
        dmatrix = xgb.DMatrix(X)
        preds = model.predict(dmatrix)
        return np.argmax(preds, axis=1) if preds.ndim > 1 else preds
    else:
        raise TypeError("Type de modèle non supporté")

xgb_clf = load_model_safe("fraud_xgb_v5.json")

# --- 5. Analyse de risque ---
async def analyze_risk_v5(
    db: AsyncSession,
    montant: float,
    pays: str,
    numero: str,
    client_avg_spend: float,
    client_recent_days: int,
    nb_transactions_rapides: int,
    device_known: bool
):
    reasons = []
    now = datetime.utcnow()

    # Vélocité
    stmt = select(func.count(Transaction.id)).where(
        Transaction.numero == numero,
        Transaction.created_at >= (now - timedelta(minutes=5))
    )
    res = await db.execute(stmt)
    velocity = res.scalar() or 0

    # Motifs
    if velocity > MAX_TRANSACTIONS_RAPIDES:
        reasons.append("Vélocité critique : Spamming détecté")
    if montant > PROFILE_MULTIPLIER * client_avg_spend:
        reasons.append("Montant supérieur aux habitudes du client")
    if montant > HIGH_AMOUNT_THRESHOLD:
        reasons.append("Montant atypique : Seuil élevé")
    if pays.upper() in HIGH_RISK_COUNTRIES:
        reasons.append("Risque géographique : Zone de vigilance")
    if client_recent_days < ACCOUNT_RECENT_DAYS:
        reasons.append("Compte récemment créé avec forte activité")
    if not device_known:
        reasons.append("Appareil ou adresse IP inconnu")

    # Coordonnées
    coords = get_coords(pays)

    # Score IA
    X = np.array([[montant, velocity, now.hour]])
    try:
        prob = xgb_clf.predict(xgb.DMatrix(X))[0]
        score_base = int(prob * 100)
    except:
        score_base = 85 if (montant > 50000 and velocity > 2) else 15

    final_score = min(int(score_base + random.randint(0, 3)), 100)

    if final_score >= FRAUD_THRESHOLD:
        reasons.append("Score IA élevé")
    if not reasons:
        reasons.append("Transaction conforme")

    return final_score, reasons, coords
