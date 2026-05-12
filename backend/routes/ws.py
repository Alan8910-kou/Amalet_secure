from fastapi import APIRouter, WebSocket, WebSocketDisconnect
import asyncio
from backend.workers.redis_ws import manager  # ✅ utilise le même manager que services/transactions.py

router = APIRouter()

# --- Endpoint principal pour le dashboard ---
@router.websocket("/ws")
async def websocket_main(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            try:
                # On attend un éventuel message du client (non obligatoire)
                data = await asyncio.wait_for(websocket.receive_text(), timeout=30)
                # Echo facultatif (utile pour tester la connexion)
                await websocket.send_json({"type": "ECHO", "data": data})
            except asyncio.TimeoutError:
                # ✅ Envoie un ping si aucun message reçu
                await websocket.send_json({"type": "PING", "data": "still alive"})
    except WebSocketDisconnect:
        await manager.disconnect(websocket)
        print("Client déconnecté (/ws)")


# --- Endpoint secondaire pour notifications spécifiques ---
@router.websocket("/ws/notifications")
async def websocket_notifications(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            try:
                data = await asyncio.wait_for(websocket.receive_text(), timeout=30)
                await websocket.send_json({"type": "ECHO", "data": data})
            except asyncio.TimeoutError:
                await websocket.send_json({"type": "PING", "data": "still alive"})
    except WebSocketDisconnect:
        await manager.disconnect(websocket)
        print("Client déconnecté (/ws/notifications)")
