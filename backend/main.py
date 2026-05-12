# backend/main.py
import logging
import os
import asyncio
from fastapi import FastAPI, Request, WebSocket, Depends
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from backend.database import engine, get_session
from backend.routes import auth, transactions, stats, admin, ws
from backend.workers.redis_ws import redis_listener, manager
from backend.ml.predictor import load_model
from backend.security.jwt import verify_token
from backend.config import settings  # ✅ utilise Settings
from backend.services.transactions import simulate_transactions  # ✅ ajout simulation

# --- Logger ---
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# --- FastAPI app ---
app = FastAPI(title="AMALET SECURE AI v4 - REFACTORED")

# --- CORS ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Routers ---
app.include_router(auth.router)
app.include_router(transactions.router)
app.include_router(stats.router)
app.include_router(admin.router)
app.include_router(ws.router)


# --- Middleware JWT ---
@app.middleware("http")
async def jwt_middleware(request: Request, call_next):
    if request.method == "OPTIONS":
        return await call_next(request)

    public_paths = [
        "/auth/login",
        "/auth/register",
        "/openapi.json",
        "/docs",
        "/transactions",
        "/simulate",
        "/fraud/stats",       # ✅ ajouté
        "/fraud/alerts",      # ✅ ajouté
    ]
    if any(request.url.path.startswith(path) for path in public_paths):
        return await call_next(request)

    if request.url.path.startswith("/ws"):
        return await call_next(request)

    auth_header: str | None = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return JSONResponse(status_code=401, content={"detail": "Token manquant"})

    token = auth_header.split(" ", 1)[1]
    try:
        payload = verify_token(token)
        request.state.user = payload.get("sub")
    except Exception:
        return JSONResponse(status_code=401, content={"detail": "Token invalide ou expiré"})

    return await call_next(request)


# --- Startup ---
@app.on_event("startup")
async def startup_event():
    try:
        from backend.ml import predictor
        predictor.load_model(
            xgb_path=settings.MODEL_PATH, 
            iso_path=os.path.join("backend", "models", "fraud_model.pkl")
        )
        logger.info("✅ ML models loaded (XGBoost + IsolationForest)")
    except Exception as e:
        logger.warning(f"Impossible de charger les modèles ML: {e}. Fallback heuristique activé")

    try:
        redis_url = settings.REDIS_URL
        logger.info(f"Tentative de connexion à Redis sur {redis_url}")
        asyncio.create_task(redis_listener())
    except Exception as e:
        logger.warning(f"Redis indisponible, skip listener: {e}")


# --- Shutdown ---
@app.on_event("shutdown")
async def shutdown_event():
    await engine.dispose()
    logger.info("Database engine disposed")


@app.get("/stats/trends") 
def get_trends(granularity: str = "hour", limit: int = 24): 
    return {"granularity": granularity, "limit": limit, "data": [1,2,3,4]}


# --- Simulation ---
@app.post("/simulate/")
async def simulate(db=Depends(get_session)):
    """Endpoint pour lancer une simulation de transactions fictives."""
    results = await simulate_transactions(db, count=5)
    return {"simulated": results}


# --- Nouveaux endpoints Fraude ---
@app.get("/fraud/alerts")
async def get_fraud_alerts(db=Depends(get_session)):
    """
    Retourne les 10 dernières transactions frauduleuses depuis la base.
    """
    query = text("""
        SELECT numero, pays, score, statut, created_at
        FROM transactions
        WHERE statut = 'FRAUDE'
        ORDER BY created_at DESC
        LIMIT 10;
    """)
    rows = db.execute(query).fetchall()

    alerts = []
    for row in rows:
        alerts.append({
            "type": "fraud",
            "message": f"Transaction {row.numero} suspecte ({row.pays}, score {row.score}%)",
            "created_at": row.created_at.isoformat() if row.created_at else None
        })

    return alerts


@app.get("/fraud/stats")
async def get_fraud_stats(db=Depends(get_session)):
    """
    Retourne des statistiques agrégées : nombre de fraudes vs légitimes par heure.
    """
    query = text("""
        SELECT DATE_TRUNC('hour', created_at) AS heure,
               SUM(CASE WHEN statut = 'FRAUDE' THEN 1 ELSE 0 END) AS fraud,
               SUM(CASE WHEN statut != 'FRAUDE' THEN 1 ELSE 0 END) AS legit
        FROM transactions
        GROUP BY heure
        ORDER BY heure DESC
        LIMIT 12;
    """)
    rows = db.execute(query).fetchall()

    labels = [row.heure.strftime("%Hh") for row in rows]
    fraud = [row.fraud for row in rows]
    legit = [row.legit for row in rows]

    return {
        "labels": labels[::-1],  # du plus ancien au plus récent
        "fraud": fraud[::-1],
        "legit": legit[::-1],
    }
