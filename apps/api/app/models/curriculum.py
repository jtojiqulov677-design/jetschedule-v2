import uuid
from typing import Optional

from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class CurriculumEntry(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "curriculum_entries"

    school_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("schools.id", ondelete="CASCADE"), nullable=False
    )
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False
    )
    class_group_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("class_groups.id", ondelete="CASCADE"), nullable=False
    )
    subject_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("subjects.id", ondelete="CASCADE"), nullable=False
    )
    teacher_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("teachers.id", ondelete="CASCADE"), nullable=False
    )
    hours_per_week: Mapped[int] = mapped_column(Integer, nullable=False)
    lesson_duration: Mapped[int] = mapped_column(Integer, default=1, nullable=False)  # in periods
    preferred_room_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("rooms.id", ondelete="SET NULL"), nullable=True
    )
    requires_room_type: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    student_group_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("student_groups.id", ondelete="SET NULL"), nullable=True
    )

    # Relationships
    school: Mapped["School"] = relationship("School", back_populates="curriculum_entries")
    academic_year: Mapped["AcademicYear"] = relationship("AcademicYear")
    class_group: Mapped["ClassGroup"] = relationship("ClassGroup")
    subject: Mapped["Subject"] = relationship("Subject")
    teacher: Mapped["Teacher"] = relationship("Teacher")
    preferred_room: Mapped[Optional["Room"]] = relationship("Room", foreign_keys=[preferred_room_id])
    student_group: Mapped[Optional["StudentGroup"]] = relationship("StudentGroup")
