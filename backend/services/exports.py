# backend/services/exports.py
import io
import pandas as pd
from fastapi.responses import StreamingResponse
from backend.security.crypto import decrypt_val_bytes
from backend.models import Transaction
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

async def export_transactions_excel(db: AsyncSession):
    res = await db.execute(select(Transaction))
    rows = res.scalars().all()
    audit_data = []
    for r in rows:
        try:
            montant = decrypt_val_bytes(r.montant_enc)
        except Exception:
            montant = "ERROR_DECRYPT"
        audit_data.append({
            "ID": r.id,
            "Numero": r.numero,
            "Montant": montant,
            "Risque": f"{r.score}%",
            "Statut": r.statut,
            "Date": r.created_at.strftime("%Y-%m-%d %H:%M")
        })
    df = pd.DataFrame(audit_data)
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine="openpyxl") as writer:
        df.to_excel(writer, index=False)
    output.seek(0)
    return StreamingResponse(output, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")