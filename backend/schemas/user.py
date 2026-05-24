from pydantic import BaseModel, EmailStr
from uuid import UUID
from datetime import datetime


class UserOut(BaseModel):
    id: UUID
    email: EmailStr
    username: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True