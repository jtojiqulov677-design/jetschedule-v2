import enum
import uuid
from typing import Optional

from sqlalchemy import Boolean, Enum, Float, ForeignKey, JSON, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class ConstraintType(str, enum.Enum):
    teacher_unavailable = "teacher_unavailable"
    room_unavailable = "room_unavailable"
    class_unavailable = "class_unavailable"
    subject_max_per_day = "subject_max_per_day"
    subject_min_gap = "subject_min_gap"
    max_consecutive_lessons = "max_consecutive_lessons"
    max_gaps_per_day = "max_gaps_per_day"
    teacher_max_gaps = "teacher_max_gaps"
    preferred_time = "preferred_time"
    forbidden_time = "forbidden_time"
    mandatory_time = "mandatory_time"
    room_requirement = "room_requirement"
    lesson_order = "lesson_order"
    same_day_requirement = "same_day_requirement"
    different_day_requirement = "different_day_requirement"


class TargetType(str, enum.Enum):
    teacher = "teacher"
    class_ = "class"
    room = "room"
    subject = "subject"
    global_ = "global"


class Constraint(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "constraints"

    school_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("schools.id", ondelete="CASCADE"), nullable=False
    )
    constraint_type: Mapped[ConstraintType] = mapped_column(
        Enum(ConstraintType, name="constraint_type_enum"),
        nullable=False,
    )
    target_type: Mapped[TargetType] = mapped_column(
        Enum(TargetType, name="target_type_enum"),
        nullable=False,
    )
    target_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), nullable=True
    )
    parameters: Mapped[Optional[dict]] = mapped_column(JSON, default={}, nullable=True)
    weight: Mapped[float] = mapped_column(Float, default=100.0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    school: Mapped["School"] = relationship("School", back_populates="constraints")
