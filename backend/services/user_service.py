from sqlalchemy.orm import Session
from models.user import User


def search_users(db: Session, username: str, exclude_user_id) -> list[User]:
    return (
        db.query(User)
        .filter(
            User.username.ilike(f"%{username}%"),
            User.id != exclude_user_id,
        )
        .all()
    )
