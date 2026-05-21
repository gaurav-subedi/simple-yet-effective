from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from uuid import UUID

from core.database import SessionLocal
from core.security import decode_access_token
from models.user import User
from services.conversation_service import get_conversation, create_message
from ws.connection_manager import manager
from schemas.message import MessageOut

router = APIRouter()


@router.websocket("/ws/{conversation_id}")
async def websocket_endpoint(
    websocket: WebSocket,
    conversation_id: UUID,
    token: str = Query(...),
):
    # Step 1: verify the token before accepting the connection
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

        # Step 2: confirm the user is a participant in this conversation
        if not get_conversation(db, conversation_id, user):
            await websocket.close(code=1008)
            return
    finally:
        db.close()

    # Step 3: auth passed — accept and register the connection
    await manager.connect(websocket, str(conversation_id))

    try:
        # Step 4: listen for messages in a loop
        while True:
            content = await websocket.receive_text()

            db = SessionLocal()
            try:
                message = create_message(db, conversation_id, user, content)
                if message:
                    out = MessageOut.model_validate(message)
                    await manager.broadcast(out.model_dump(mode="json"), str(conversation_id))
            finally:
                db.close()

    except WebSocketDisconnect:
        # Step 5: client disconnected — remove from the manager
        manager.disconnect(websocket, str(conversation_id))
