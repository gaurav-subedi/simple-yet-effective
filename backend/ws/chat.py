import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from uuid import UUID

from core.database import SessionLocal
from core.security import decode_access_token
from models.user import User
from models.participant import ConversationParticipant
from services.conversation_service import get_conversation, create_message, mark_read
from ws.connection_manager import manager
from schemas.message import MessageOut

router = APIRouter()


@router.websocket("/ws/{conversation_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    conversation_id: UUID,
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
        if not get_conversation(db, conversation_id, user):
            await websocket.close(code=1008)
            return
    finally:
        db.close()

    await manager.connect(websocket, str(conversation_id))

    try:
        while True:
            raw = await websocket.receive_text()

            try:
                data = json.loads(raw)
            except (json.JSONDecodeError, ValueError):
                data = {"type": "message", "content": raw}

            msg_type = data.get("type", "message")

            if msg_type == "message":
                content = data.get("content", "").strip()
                if not content:
                    continue
                db = SessionLocal()
                try:
                    message = create_message(db, conversation_id, user, content)
                    if message:
                        out = MessageOut.model_validate(message)
                        out_dict = out.model_dump(mode="json")
                        out_dict["type"] = "message"
                        await manager.broadcast(out_dict, str(conversation_id))

                        # notify all participants via global notification WS
                        participants = (
                            db.query(ConversationParticipant)
                            .filter(ConversationParticipant.conversation_id == conversation_id)
                            .all()
                        )
                        user_ids = [str(p.user_id) for p in participants]
                        await manager.notify_users(
                            user_ids,
                            {"type": "new_message", "conversation_id": str(conversation_id)},
                        )
                finally:
                    db.close()

            elif msg_type == "typing":
                await manager.broadcast_except(
                    {"type": "typing", "user_id": str(user.id), "username": user.username},
                    str(conversation_id),
                    websocket,
                )

            elif msg_type == "read":
                db = SessionLocal()
                try:
                    last_read_at = mark_read(db, conversation_id, user)
                    if last_read_at:
                        await manager.broadcast_except(
                            {
                                "type": "read",
                                "user_id": str(user.id),
                                "last_read_at": last_read_at.isoformat(),
                            },
                            str(conversation_id),
                            websocket,
                        )
                finally:
                    db.close()

    except WebSocketDisconnect:
        manager.disconnect(websocket, str(conversation_id))
