from sqlalchemy.orm import Session
from uuid import UUID
from datetime import datetime, timezone

from models.conversation import Conversation
from models.participant import ConversationParticipant
from models.message import Message
from models.user import User


def create_conversation(db: Session, creator: User, participant_ids: list[UUID], name: str | None) -> Conversation:
    conversation = Conversation(name=name)
    db.add(conversation)
    db.flush()  # populate conversation.id before inserting participants

    all_ids = list({creator.id, *participant_ids})
    for user_id in all_ids:
        db.add(ConversationParticipant(conversation_id=conversation.id, user_id=user_id))

    db.commit()
    db.refresh(conversation)
    return conversation


def get_user_conversations(db: Session, user: User) -> list[Conversation]:
    return (
        db.query(Conversation)
        .join(ConversationParticipant)
        .filter(ConversationParticipant.user_id == user.id)
        .all()
    )


def get_conversation(db: Session, conversation_id: UUID, user: User) -> Conversation | None:
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id).first()
    if not conversation:
        return None
    if not any(p.user_id == user.id for p in conversation.participants):
        return None
    return conversation


def create_message(db: Session, conversation_id: UUID, sender: User, content: str) -> Message | None:
    if not get_conversation(db, conversation_id, sender):
        return None
    message = Message(conversation_id=conversation_id, sender_id=sender.id, content=content)
    db.add(message)
    db.commit()
    db.refresh(message)
    return message


def mark_read(db: Session, conversation_id: UUID, user: User) -> datetime | None:
    participant = (
        db.query(ConversationParticipant)
        .filter(
            ConversationParticipant.conversation_id == conversation_id,
            ConversationParticipant.user_id == user.id,
        )
        .first()
    )
    if participant:
        participant.last_read_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(participant)
        return participant.last_read_at
    return None


def get_messages(
    db: Session,
    conversation_id: UUID,
    user: User,
    limit: int = 50,
    before: UUID | None = None,
) -> list[Message] | None:
    if not get_conversation(db, conversation_id, user):
        return None

    query = db.query(Message).filter(Message.conversation_id == conversation_id)

    if before:
        cursor = db.query(Message).filter(Message.id == before).first()
        if cursor:
            query = query.filter(Message.created_at < cursor.created_at)

    return query.order_by(Message.created_at.desc()).limit(limit).all()
