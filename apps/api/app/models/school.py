import uuid
from typing import List, Optional

from sqlalchemy import Boolean, String, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class School(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "schools"

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    address: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    logo_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    timezone: Mapped[str] = mapped_column(String(50), default="Asia/Tashkent", nullable=False)
    locale: Mapped[str] = mapped_column(String(10), default="uz", nullable=False)
    week_days: Mapped[list] = mapped_column(JSON, default=[1, 2, 3, 4, 5, 6], nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    academic_years: Mapped[List["AcademicYear"]] = relationship(
        "AcademicYear", back_populates="school", lazy="selectin"
    )
    bell_schedules: Mapped[List["BellSchedule"]] = relationship(
        "BellSchedule", back_populates="school", lazy="selectin"
    )
    teachers: Mapped[List["Teacher"]] = relationship(
        "Teacher", back_populates="school", lazy="selectin"
    )
    subjects: Mapped[List["Subject"]] = relationship(
        "Subject", back_populates="school", lazy="selectin"
    )
    class_groups: Mapped[List["ClassGroup"]] = relationship(
        "ClassGroup", back_populates="school", lazy="selectin"
    )
    rooms: Mapped[List["Room"]] = relationship(
        "Room", back_populates="school", lazy="selectin"
    )
    users: Mapped[List["User"]] = relationship(
        "User", back_populates="school", lazy="selectin"
    )
    timetables: Mapped[List["Timetable"]] = relationship(
        "Timetable", back_populates="school", lazy="selectin"
    )
    constraints: Mapped[List["Constraint"]] = relationship(
        "Constraint", back_populates="school", lazy="selectin"
    )
    curriculum_entries: Mapped[List["CurriculumEntry"]] = relationship(
        "CurriculumEntry", back_populates="school", lazy="selectin"
    )
