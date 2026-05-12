# backend/services/stats.py
from sqlalchemy import select, func, case, Float
from sqlalchemy.ext.asyncio import AsyncSession
from backend.models import Transaction
from typing import Literal
import logging

logger = logging.getLogger(__name__)

async def get_trends(db: AsyncSession, granularity: Literal["hour","day","week","month","year"], limit: int):
    bucket_expr = func.date_trunc(granularity, Transaction.created_at).label("bucket")
    total_expr = func.count().label("total")
    fraud_expr = (
        (
            func.sum(
                case((Transaction.statut == "FRAUDE", 1), else_=0)
            ).cast(Float)   # ✅ utiliser Float au lieu de "Float"
            / func.nullif(func.count(), 0) * 100
        ).label("fraudes")
    )
    stmt = (
        select(bucket_expr, total_expr, fraud_expr)
        .group_by(bucket_expr)
        .order_by(bucket_expr.desc())
        .limit(limit)
    )
    res = await db.execute(stmt)
    rows = res.all()
    return rows
