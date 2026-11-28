import enum
import uuid
from typing import List, Optional

from sqlalchemy import Boolean, Enum, Float, ForeignKey, Integer, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class TimetableStatus(str, enum.Enum):
    draft = "draft"
    generating = "generating"
    ready = "ready"
    published = "published"
    archived = "archived"


class SolverStrategy(str, enum.Enum):
    A = "A"
    B = "B"
    C = "C"
    D = "D"
    E = "E"


class Timetable(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "timetables"

    school_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("schools.id", ondelete="CASCADE"), nullable=False
    )
    academic_year_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("academic_years.id", ondelete="CASCADE"), nullable=False
    )
    term_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("terms.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[TimetableStatus] = mapped_column(
        Enum(TimetableStatus, name="timetable_status_enum"),
        default=TimetableStatus.draft,
        nullable=False,
    )
    bell_schedule_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("bell_schedules.id", ondelete="CASCADE"), nullable=False
    )
    solver_strategy: Mapped[Optional[SolverStrategy]] = mapped_column(
        Enum(SolverStrategy, name="solver_strategy_enum"),
        nullable=True,
    )
    score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    generation_time_seconds: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_by_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    # Relationships
    school: Mapped["School"] = relationship("School", back_populates="timetables")
    academic_year: Mapped["AcademicYear"] = relationship("AcademicYear")
    term: Mapped["Term"] = relationship("Term")
    bell_schedule: Mapped["BellSchedule"] = relationship("BellSchedule")
    created_by: Mapped[Optional["User"]] = relationship("User", foreign_keys=[created_by_id])
    slots: Mapped[List["TimetableSlot"]] = relationship(
        "TimetableSlot", back_populates="timetable", lazy="selectin",
        cascade="all, delete-orphan",
    )


class TimetableSlot(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "timetable_slots"

    timetable_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("timetables.id", ondelete="CASCADE"), nullable=False
    )
    day_of_week: Mapped[int] = mapped_column(Integer, nullable=False)  # 1-7
    period_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("periods.id", ondelete="CASCADE"), nullable=False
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
    room_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False
    )
    student_group_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("student_groups.id", ondelete="SET NULL"), nullable=True
    )
    is_pinned: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_manual: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Relationships
    timetable: Mapped["Timetable"] = relationship("Timetable", back_populates="slots")
    period: Mapped["Period"] = relationship("Period")
    class_group: Mapped["ClassGroup"] = relationship("ClassGroup")
    subject: Mapped["Subject"] = relationship("Subject")
    teacher: Mapped["Teacher"] = relationship("Teacher")
    room: Mapped["Room"] = relationship("Room")
    student_group: Mapped[Optional["StudentGroup"]] = relationship("StudentGroup")
