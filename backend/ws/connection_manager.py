from collections import defaultdict
from fastapi import WebSocket


class ConnectionManager:
    def __init__(self):
        # conversation_id → active WebSocket connections
        self.active: dict[str, list[WebSocket]] = defaultdict(list)
        # user_id → notification WebSocket connections
        self.user_connections: dict[str, list[WebSocket]] = defaultdict(list)

    async def connect(self, websocket: WebSocket, conversation_id: str):
        await websocket.accept()
        self.active[conversation_id].append(websocket)

    def disconnect(self, websocket: WebSocket, conversation_id: str):
        if websocket in self.active[conversation_id]:
            self.active[conversation_id].remove(websocket)

    async def broadcast(self, message: dict, conversation_id: str):
        for connection in list(self.active[conversation_id]):
            await connection.send_json(message)

    async def broadcast_except(self, message: dict, conversation_id: str, exclude: WebSocket):
        for connection in list(self.active[conversation_id]):
            if connection is not exclude:
                await connection.send_json(message)

    async def connect_user(self, websocket: WebSocket, user_id: str) -> bool:
        """Accept and register a notification connection. Returns True if user was previously offline."""
        was_offline = len(self.user_connections[user_id]) == 0
        await websocket.accept()
        self.user_connections[user_id].append(websocket)
        return was_offline

    def disconnect_user(self, websocket: WebSocket, user_id: str) -> bool:
        """Remove a notification connection. Returns True if user is now fully offline."""
        if websocket in self.user_connections[user_id]:
            self.user_connections[user_id].remove(websocket)
        return len(self.user_connections[user_id]) == 0

    def get_online_user_ids(self) -> list[str]:
        return [uid for uid, conns in self.user_connections.items() if conns]

    async def notify_users(self, user_ids: list[str], message: dict):
        for user_id in user_ids:
            for connection in list(self.user_connections[user_id]):
                await connection.send_json(message)

    async def broadcast_presence(self, user_id: str, status: str):
        """Broadcast online/offline status to all other connected users."""
        event = {"type": "presence", "user_id": user_id, "status": status}
        for uid, connections in list(self.user_connections.items()):
            if uid != user_id:
                for conn in list(connections):
                    try:
                        await conn.send_json(event)
                    except Exception:
                        pass


manager = ConnectionManager()
