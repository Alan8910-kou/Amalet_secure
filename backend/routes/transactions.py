# backend/routes/transactions.py
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_session  # alias qui marche aussi pour get_async_db
from backend.schemas import TransactionIn, TransactionOut
from backend.services.transactions import create_and_analyze, simulate_transactions

router = APIRouter(prefix="/transactions", tags=["transactions"])

@router.post("/", response_model=TransactionOut)
async def create_transaction(transaction: TransactionIn, db: AsyncSession = Depends(get_session)):
    # ✅ appelle le service qui gère DB + ML + broadcast WebSocket + alertes
    tx = await create_and_analyze(transaction, db)
    return TransactionOut.from_orm(tx)

@router.post("/simulate/")
async def simulate(db: AsyncSession = Depends(get_session)):
    """
    Génère des transactions fictives pour la démo.
    """
    await simulate_transactions(db)  # appelle ton service qui crée des transactions fictives
    return {"status": "simulation started"}
