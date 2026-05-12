import logging
import random
import asyncio
from sqlalchemy.ext.asyncio import AsyncSession
from backend.models import Transaction
from backend.security.crypto import encrypt_val_str
from backend.schemas import TransactionIn
from backend.config import FRAUD_THRESHOLD
from backend.ml.predictor import predict_proba
from backend.workers.redis_ws import anonymize_id_hmac, mask_amount, safe_coords, manager

logger = logging.getLogger(__name__)

async def create_and_analyze(transaction: TransactionIn, db: AsyncSession):
    # call ML predictor features
    features = [[float(transaction.montant), 0, 0]]
    try:
        preds = predict_proba(features, meta=transaction.dict())

        # ✅ Normalisation de la sortie pour éviter IndexError
        if preds.ndim == 1:
            prob = float(preds[0])
        elif preds.ndim == 2:
            if preds.shape[1] > 1:
                prob = float(preds[0][1])   # proba classe "fraude"
            else:
                prob = float(preds[0][0])   # une seule valeur
        else:
            prob = float(preds.flatten()[0])

        score = int(prob * 100)
        source = "ML"   # ✅ modèle utilisé
    except Exception:
        logger.exception("ML prediction failed, using heuristic")
        score = 85 if float(transaction.montant) > 50000 else 15
        source = "heuristic"   # ✅ fallback utilisé
   
    statut = "FRAUDE" if score >= FRAUD_THRESHOLD else "OK"

    # store encrypted montant as bytes
    montant_enc = encrypt_val_str(str(transaction.montant))
    db_tx = Transaction(
        numero=transaction.numero,
        montant_enc=montant_enc,
        pays=transaction.pays,
        statut=statut,
        score=score
    )
    db.add(db_tx)
    await db.commit()
    await db.refresh(db_tx)

    # ✅ broadcast safe message vers Redis (anonymisé)
    safe_msg = {
        "client_hash": anonymize_id_hmac(transaction.client_id),
        "montant_bucket": mask_amount(float(transaction.montant)),
        "pays": transaction.pays,
        "statut": statut,
        "score": score,
        "reasons": ["IA score" if score >= FRAUD_THRESHOLD else "OK"],
        "coords": safe_coords((0.0, 0.0)),
        "source": source   # ✅ origine de la prédiction
    }
    try:
        await manager.broadcast_to_redis(safe_msg)
    except Exception as e:
        logger.warning(f"Redis indisponible, skip broadcast: {e}")

    # ✅ broadcast direct vers WebSocket dashboard (enrichi)
    try:
        await manager.broadcast({
            "event": "new_transaction",
            "data": {
                "numero": transaction.numero,
                "montant": float(transaction.montant),
                "pays": transaction.pays,
                "statut": statut,
                "score": score,
                "source": source,
                "created_at": str(getattr(db_tx, "created_at", "")),  # ✅ ajout
                "coords": safe_coords((0.0, 0.0)),                    # ✅ ajout
                "reasons": ["IA score" if score >= FRAUD_THRESHOLD else "OK"]  # ✅ ajout
            }
        })
    except Exception as e:
        logger.warning(f"WebSocket indisponible, skip broadcast: {e}")

    # ✅ broadcast alerte si conditions spéciales
    if float(transaction.montant) > 900:
        try:
            await manager.broadcast({
                "event": "alert",
                "data": {
                    "type": "high_amount",
                    "message": f"Transaction élevée détectée: {transaction.montant} {transaction.pays}, source={source}"
                }
            })
        except Exception as e:
            logger.warning(f"WebSocket indisponible, skip broadcast: {e}")

    if statut == "FRAUDE":
        try:
            await manager.broadcast({
                "event": "alert",
                "data": {
                    "type": "fraud_detected",
                    "message": f"Transaction suspecte détectée: ref {transaction.numero}, score {score}, source={source}"
                }
            })
        except Exception as e:
            logger.warning(f"WebSocket indisponible, skip broadcast: {e}")

    return db_tx


# --- Simulation de transactions ---
async def simulate_transactions(db: AsyncSession, duration_minutes: int = 20):
    """
    Simule des transactions fictives pendant ~duration_minutes.
    Mélange FRAUDE, SUSPECT et NORMAL avec pause de 2 à 5 secondes.
    """
    pays_list = ["France", "Canada", "USA", "Gabon", "UK", "Cameroun", "Nigeria"]
    start_time = asyncio.get_event_loop().time()
    duration = duration_minutes * 60  # en secondes

    results = []

    while (asyncio.get_event_loop().time() - start_time) < duration:
        statut = random.choice(["NORMAL", "SUSPECT", "FRAUDE"])
        montant = round(random.uniform(10, 200000), 2)  # ✅ arrondi à 2 décimales
        pays = random.choice(pays_list)

        tx = TransactionIn(
            numero=f"SIM-{random.randint(1000,9999)}",
            montant=montant,
            pays=pays,
            client_id=f"client-{random.randint(1,1000)}",
            device=random.choice(["mobile", "web", "pos"]),
            ip="127.0.0.1"
        )

        db_tx = await create_and_analyze(tx, db)
        results.append({
            "numero": db_tx.numero,
            "montant": float(tx.montant),
            "pays": tx.pays,
            "statut": db_tx.statut,
            "score": db_tx.score,
            "created_at": str(getattr(db_tx, "created_at", ""))  # ✅ ajout pour cohérence
        })

        # Pause entre transactions (2 à 5 secondes)
        await asyncio.sleep(random.randint(2, 5))

    return results
