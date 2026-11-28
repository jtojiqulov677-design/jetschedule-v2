import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.message import Message, MessageType
from app.schemas.message import (
    MarkReadRequest,
    MessageCreate,
    MessageResponse,
    MessageUpdate,
    UnreadCountResponse,
)

router = APIRouter()


@router.get("/", response_model=List[MessageResponse])
async def list_messages(
    school_id: uuid.UUID,
    message_type: Optional[MessageType] = None,
    target_role: Optional[str] = None,
    is_read: Optional[bool] = None,
    is_pinned: Optional[bool] = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
):
    query = select(Message).where(Message.school_id == school_id)
    if message_type is not None:
        query = query.where(Message.message_type == message_type)
    if target_role is not None:
        query = query.where(Message.target_role == target_role)
    if is_read is not None:
        query = query.where(Message.is_read == is_read)
    if is_pinned is not None:
        query = query.where(Message.is_pinned == is_pinned)
    query = query.order_by(Message.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
async def create_message(data: MessageCreate, db: AsyncSession = Depends(get_db)):
    message = Message(**data.model_dump())
    db.add(message)
    await db.flush()
    await db.refresh(message)
    return message


@router.get("/unread-count", response_model=UnreadCountResponse)
async def unread_count(
    school_id: uuid.UUID,
    target_role: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
):
    conditions = [Message.school_id == school_id, Message.is_read == False]
    if target_role is not None:
        conditions.append(Message.target_role == target_role)
    result = await db.execute(
        select(func.count(Message.id)).where(and_(*conditions))
    )
    count = result.scalar() or 0
    return UnreadCountResponse(unread_count=count)


@router.post("/mark-read", response_model=List[MessageResponse])
async def mark_read(data: MarkReadRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Message).where(Message.id.in_(data.message_ids))
    )
    messages = result.scalars().all()
    for msg in messages:
        msg.is_read = True
    await db.flush()
    for msg in messages:
        await db.refresh(msg)
    return messages


@router.get("/{message_id}", response_model=MessageResponse)
async def get_message(message_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Message).where(Message.id == message_id))
    message = result.scalar_one_or_none()
    if not message:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")
    return message


@router.put("/{message_id}", response_model=MessageResponse)
async def update_message(
    message_id: uuid.UUID, data: MessageUpdate, db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Message).where(Message.id == message_id))
    message = result.scalar_one_or_none()
    if not message:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(message, key, value)
    await db.flush()
    await db.refresh(message)
    return message


@router.delete("/{message_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_message(message_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Message).where(Message.id == message_id))
    message = result.scalar_one_or_none()
    if not message:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")
    await db.delete(message)
    await db.flush()
