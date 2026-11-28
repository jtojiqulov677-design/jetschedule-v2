import enum
import uuid
from typing import List, Optional

from sqlalchemy import Boolean, Enum, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class GroupType(str, enum.Enum):
    full = "full"
    subgroup = "subgroup"
    elective = "elective"


class ClassGroup(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "class_groups"

    school_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("schools.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(20), nullable=False)  # e.g. '5A'
    grade_level: Mapped[int] = mapped_column(Integer, nullable=False)  # 1-11
    capacity: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    class_teacher_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    school: Mapped["School"] = relationship("School", back_populates="class_groups")
    class_teacher: Mapped[Optional["Teacher"]] = relationship("Teacher", foreign_keys=[class_teacher_id])
    student_groups: Mapped[List["StudentGroup"]] = relationship(
        "StudentGroup", back_populates="class_group", lazy="selectin",
        cascade="all, delete-orphan",
    )


class StudentGroup(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "student_groups"

    class_group_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("class_groups.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(50), nullable=False)  # e.g. 'Guruh 1'
    group_type: Mapped[GroupType] = mapped_column(
        Enum(GroupType, name="group_type_enum"),
        default=GroupType.full,
        nullable=False,
    )

    # Relationships
    class_group: Mapped["ClassGroup"] = relationship("ClassGroup", back_populates="student_groups")
