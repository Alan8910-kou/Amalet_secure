# backend/workers/redis_ws.py
import asyncio
import json
import hmac
import hashlib
import os
import logging
from typing import List, Dict, Any
from redis import asyncio as aioredis
from fastapi import WebSocket

# --- Logger ---
logger = logging.getLogger(__name__)

# --- Configuration ---
REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379")
SECRET_KEY = os.getenv("SECRET_KEY")

if not SECRET_KEY:
    logger.error("SECRET_KEY is not set. Aborting startup.")
    raise RuntimeError("SECRET_KEY environment variable is required")

# --- Redis client ---
redis_client = aioredis.from_url(REDIS_URL, decode_responses=True)

# --- Utilitaires ---
def anonymize_id_hmac(id_str: str) -> str:
    """Anonymise un identifiant avec HMAC SHA256."""
    mac = hmac.new(SECRET_KEY.encode(), id_str.encode(), hashlib.sha256).hexdigest()
    return mac[:32]

def mask_amount(amount: float) -> str:
    """Masque les montants en catégories."""
    if amount < 100:
        return "<100"
    if amount < 1000:
        return "100-999"
    return ">=1000"

def safe_coords(coords):
    """Arrondit et sécurise des coordonnées GPS."""
    try:
        lat, lon = float(coords[0]), float(coords[1])
        return {"lat": round(lat, 3), "lon": round(lon, 3)}
    except Exception:
        return None

# --- Gestionnaire de connexions WebSocket ---
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.lock = asyncio.Lock()

    async def connect(self, ws: WebSocket):
        await ws.accept()
        async with self.lock:
            self.active_connections.append(ws)

    async def disconnect(self, ws: WebSocket):
        async with self.lock:
            if ws in self.active_connections:
                self.active_connections.remove(ws)

    async def broadcast(self, message: Dict[str, Any]):
        """Diffuse un message JSON à toutes les connexions WebSocket actives."""
        async with self.lock:
            if not self.active_connections:
                return
            tasks = [conn.send_json(message) for conn in self.active_connections]

        results = await asyncio.gather(*tasks, return_exceptions=True)

        # Nettoyer les connexions échouées
        async with self.lock:
            for conn, res in zip(list(self.active_connections), results):
                if isinstance(res, Exception):
                    logger.warning(f"Erreur en broadcast WebSocket: {res}")
                    try:
                        await self.disconnect(conn)
                    except Exception:
                        pass

    async def broadcast_to_redis(self, data: Dict[str, Any]):
        """Publie un message dans Redis."""
        try:
            await redis_client.publish("amalet_tx_channel", json.dumps(data))
        except Exception as e:
            logger.warning(f"Erreur lors du publish Redis: {e}")

# Instance globale
manager = ConnectionManager()

# --- Listener Redis ---
async def redis_listener():
    """Écoute Redis et diffuse les messages aux clients WebSocket."""
    pubsub = redis_client.pubsub()
    await pubsub.subscribe("amalet_tx_channel")

    try:
        async for message in pubsub.listen():
            if message.get("type") == "message":
                raw = message.get("data")
                if isinstance(raw, bytes):
                    raw = raw.decode()

                try:
                    data = json.loads(raw)
                except Exception:
                    continue

                # Diffuser aux connexions actives
                await manager.broadcast(data)
    finally:
        await pubsub.unsubscribe("amalet_tx_channel")
