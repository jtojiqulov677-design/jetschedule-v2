import enum
import uuid
from typing import Optional

from sqlalchemy import Boolean, Enum, ForeignKey, Integer, JSON, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class RoomType(str, enum.Enum):
    classroom = "classroom"
    lab = "lab"
    gym = "gym"
    computer = "computer"
    library = "library"
    assembly = "assembly"
    other = "other"


class Room(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "rooms"

    school_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("schools.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    short_name: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    capacity: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    floor: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    room_type: Mapped[RoomType] = mapped_column(
        Enum(RoomType, name="room_type_enum"),
        default=RoomType.classroom,
        nullable=False,
    )
    equipment: Mapped[Optional[list]] = mapped_column(JSON, default=[], nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    school: Mapped["School"] = relationship("School", back_populates="rooms")
