import enum
import uuid
from datetime import time
from typing import List, Optional

from sqlalchemy import Boolean, Enum, ForeignKey, Integer, String, Time
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class PeriodType(str, enum.Enum):
    lesson = "lesson"
    break_ = "break"
    lunch = "lunch"


class BellSchedule(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "bell_schedules"

    school_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("schools.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)  # e.g. 'Asosiy', 'Qisqartirilgan'
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Relationships
    school: Mapped["School"] = relationship("School", back_populates="bell_schedules")
    periods: Mapped[List["Period"]] = relationship(
        "Period", back_populates="bell_schedule", lazy="selectin",
        cascade="all, delete-orphan",
    )


class Period(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "periods"

    bell_schedule_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("bell_schedules.id", ondelete="CASCADE"), nullable=False
    )
    order_num: Mapped[int] = mapped_column(Integer, nullable=False)
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)
    period_type: Mapped[PeriodType] = mapped_column(
        Enum(PeriodType, name="period_type_enum", values_callable=lambda x: [e.value for e in x]),
        nullable=False,
    )
    label: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # e.g. '1-dars', 'Tanaffus'

    # Relationships
    bell_schedule: Mapped["BellSchedule"] = relationship("BellSchedule", back_populates="periods")
