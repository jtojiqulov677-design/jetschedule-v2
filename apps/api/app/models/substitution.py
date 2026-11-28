import enum
import uuid
from datetime import date
from typing import List, Optional

from sqlalchemy import Boolean, Date, Enum, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class AbsenceReason(str, enum.Enum):
    sick = "sick"
    personal = "personal"
    training = "training"
    other = "other"


class SubstitutionStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    completed = "completed"


class TeacherAbsence(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "teacher_absences"

    school_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("schools.id", ondelete="CASCADE"), nullable=False
    )
    teacher_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False
    )
    date: Mapped[date] = mapped_column(Date, nullable=False)
    reason: Mapped[Optional[str]] = mapped_column(
        Enum(AbsenceReason, name="absence_reason_enum", values_callable=lambda x: [e.value for e in x]),
        nullable=True,
    )
    start_period: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    end_period: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    is_full_day: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    school: Mapped["School"] = relationship("School", foreign_keys=[school_id])
    teacher: Mapped["Teacher"] = relationship("Teacher", foreign_keys=[teacher_id])
    substitutions: Mapped[List["Substitution"]] = relationship(
        "Substitution", back_populates="absence", lazy="selectin",
        cascade="all, delete-orphan",
    )


class Substitution(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "substitutions"

    school_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("schools.id", ondelete="CASCADE"), nullable=False
    )
    absence_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("teacher_absences.id", ondelete="CASCADE"), nullable=False
    )
    original_teacher_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False
    )
    substitute_teacher_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("teachers.id", ondelete="SET NULL"), nullable=True
    )
    timetable_slot_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("timetable_slots.id", ondelete="CASCADE"), nullable=False
    )
    date: Mapped[date] = mapped_column(Date, nullable=False)
    day_of_week: Mapped[int] = mapped_column(Integer, nullable=False)
    period_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("periods.id", ondelete="CASCADE"), nullable=False
    )
    class_group_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("class_groups.id", ondelete="CASCADE"), nullable=False
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False
    )
    room_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False
    )
    status: Mapped[SubstitutionStatus] = mapped_column(
        Enum(SubstitutionStatus, name="substitution_status_enum"),
        default=SubstitutionStatus.pending,
        nullable=False,
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    # Relationships
    school: Mapped["School"] = relationship("School", foreign_keys=[school_id])
    absence: Mapped["TeacherAbsence"] = relationship("TeacherAbsence", back_populates="substitutions")
    original_teacher: Mapped["Teacher"] = relationship("Teacher", foreign_keys=[original_teacher_id])
    substitute_teacher: Mapped[Optional["Teacher"]] = relationship("Teacher", foreign_keys=[substitute_teacher_id])
    timetable_slot: Mapped["TimetableSlot"] = relationship("TimetableSlot", foreign_keys=[timetable_slot_id])
    period: Mapped["Period"] = relationship("Period", foreign_keys=[period_id])
    class_group: Mapped["ClassGroup"] = relationship("ClassGroup", foreign_keys=[class_group_id])
    subject: Mapped["Subject"] = relationship("Subject", foreign_keys=[subject_id])
    room: Mapped["Room"] = relationship("Room", foreign_keys=[room_id])
    created_by: Mapped[Optional["User"]] = relationship("User", foreign_keys=[created_by_id])
