from pydantic import BaseModel
from uuid import UUID
from datetime import datetime

from schemas.user import UserOut


class MessageCreate(BaseModel):
    content: str


class MessageOut(BaseModel):
    id: UUID
    conversation_id: UUID
    sender: UserOut
    content: str
    created_at: datetime

    class Config:
        from_attributes = True
