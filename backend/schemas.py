# backend/schemas.py
from pydantic import BaseModel, Field, ConfigDict, condecimal
from datetime import datetime
from typing import List, Optional

Money = condecimal(max_digits=12, decimal_places=2)

class TransactionBase(BaseModel):
    numero: str = Field(..., min_length=8, max_length=19, example="4532123456789012")
    montant: Money = Field(..., gt=0, example=150.50)
    pays: Optional[str] = Field(None, min_length=2, max_length=50, example="France")
    model_config = ConfigDict(from_attributes=True)

class TransactionIn(TransactionBase):
    client_id: str
    client_avg_spend: Optional[float] = 0.0
    client_recent_days: Optional[int] = 999
    nb_transactions_rapides: Optional[int] = 0
    device_known: Optional[bool] = True
    ip: Optional[str] = None
    device: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class TransactionCreate(TransactionBase):
    device_id: Optional[str] = "Unknown"
    ip_address: Optional[str] = "0.0.0.0"
    model_config = ConfigDict(from_attributes=True)

class TransactionOut(TransactionBase):
    id: int
    score: int
    statut: str
    reasons: Optional[List[str]] = None
    created_at: datetime
    # ✅ Ajout pour éviter l'erreur "montant missing"
    montant: Optional[Money] = None
    model_config = ConfigDict(from_attributes=True)

class TrendPoint(BaseModel):
    name: str
    fraudes: int
    model_config = ConfigDict(from_attributes=True)

class StatsResponse(BaseModel):
    trends: List[TrendPoint]
    total_transactions: int
    fraud_transactions: int
    avg_score: float
    model_config = ConfigDict(from_attributes=True)

class Token(BaseModel):
    access_token: str
    token_type: str
    model_config = ConfigDict(from_attributes=True)
