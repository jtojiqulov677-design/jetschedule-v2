from app.schemas.academic import (
    AcademicYearCreate,
    AcademicYearUpdate,
    AcademicYearResponse,
    TermCreate,
    TermUpdate,
    TermResponse,
)
from app.schemas.bell_schedule import (
    BellScheduleCreate,
    BellScheduleUpdate,
    BellScheduleResponse,
    PeriodCreate,
    PeriodUpdate,
    PeriodResponse,
)
from app.schemas.curriculum import (
    CurriculumEntryCreate,
    CurriculumEntryUpdate,
    CurriculumEntryResponse,
)

__all__ = [
    "AcademicYearCreate",
    "AcademicYearUpdate",
    "AcademicYearResponse",
    "TermCreate",
    "TermUpdate",
    "TermResponse",
    "BellScheduleCreate",
    "BellScheduleUpdate",
    "BellScheduleResponse",
    "PeriodCreate",
    "PeriodUpdate",
    "PeriodResponse",
    "CurriculumEntryCreate",
    "CurriculumEntryUpdate",
    "CurriculumEntryResponse",
]
