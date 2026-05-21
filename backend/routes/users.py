from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from core.security import get_current_user, get_db
from models.user import User
from schemas.user import UserOut
from services.user_service import search_users

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("", response_model=list[UserOut])
def get_users(
    username: str = Query(..., min_length=1),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return search_users(db, username, exclude_user_id=current_user.id)
