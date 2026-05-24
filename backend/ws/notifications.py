from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query

from core.database import SessionLocal
from core.security import decode_access_token
from models.user import User
from ws.connection_manager import manager

router = APIRouter()


@router.websocket("/ws/notifications")
async def notifications_endpoint(
    websocket: WebSocket,
    token: str = Query(...),
):
    payload = decode_access_token(token)
    if not payload:
        await websocket.close(code=1008)
        return

    db = SessionLocal()
    try:
        user = db.query(User).filter(User.id == payload.get("sub")).first()
        if not user:
            await websocket.close(code=1008)
            return
        user_id = str(user.id)
    finally:
        db.close()

    was_offline = await manager.connect_user(websocket, user_id)

    # tell this user who is already online
    await websocket.send_json({
        "type": "online_users",
        "user_ids": manager.get_online_user_ids(),
    })

    # announce this user is now online to everyone else
    if was_offline:
        await manager.broadcast_presence(user_id, "online")

    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        now_offline = manager.disconnect_user(websocket, user_id)
        if now_offline:
            await manager.broadcast_presence(user_id, "offline")
