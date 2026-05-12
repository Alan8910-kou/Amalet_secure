# backend/routes/stats.py
from typing import Literal
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from backend.database import get_async_db
from backend.services.stats import get_trends

router = APIRouter(prefix="/stats", tags=["stats"])

@router.get("/trends")
async def get_stats_trends(
    granularity: Literal["hour","day","week","month","year"] = Query("hour"),
    limit: int = Query(24, ge=1, le=1000),
    db: AsyncSession = Depends(get_async_db),
):
    rows = await get_trends(db, granularity, limit)
    stats = []
    for row in rows:
        bucket_dt = row.bucket
        time_str = bucket_dt.strftime("%Y-%m-%d %H:%M") if granularity == "hour" else bucket_dt.strftime("%Y-%m-%d")
        stats.append({"time": time_str, "transactions": int(row.total or 0), "fraudes": round(float(row.fraudes or 0.0), 2)})
    return {"stats": stats}