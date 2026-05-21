from collections import defaultdict
from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        self.active: dict[str, list[WebSocket]] = defaultdict(list)

    async def connect(self, websocket: WebSocket, conversation_id: str):
        await websocket.accept()
        self.active[conversation_id].append(websocket)

    def disconnect(self, websocket: WebSocket, conversation_id: str):
        self.active[conversation_id].remove(websocket)

    async def broadcast(self, message: dict, conversation_id: str):
        for connection in self.active[conversation_id]:
            await connection.send_json(message)


manager = ConnectionManager()
