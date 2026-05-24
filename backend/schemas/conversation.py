from pydantic import BaseModel
from uuid import UUID
from datetime import datetime
from typing import Optional

from schemas.user import UserOut


class ParticipantOut(BaseModel):
    user_id: UUID
    user: UserOut
    joined_at: datetime
    last_read_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class ConversationCreate(BaseModel):
    participant_ids: list[UUID]
    name: Optional[str] = None


class ConversationOut(BaseModel):
    id: UUID
    name: Optional[str]
    created_at: datetime
    participants: list[ParticipantOut]

    class Config:
        from_attributes = True
