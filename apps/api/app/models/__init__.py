from app.models.base import Base, TimestampMixin
from app.models.school import School
from app.models.academic import AcademicYear, Term
from app.models.bell_schedule import BellSchedule, Period, PeriodType
from app.models.teacher import Teacher, EmploymentType
from app.models.subject import Subject
from app.models.class_group import ClassGroup, StudentGroup, GroupType
from app.models.room import Room, RoomType
from app.models.curriculum import CurriculumEntry
from app.models.constraint import Constraint, ConstraintType, TargetType
from app.models.timetable import Timetable, TimetableSlot, TimetableStatus, SolverStrategy
from app.models.user import User, UserRole
from app.models.substitution import TeacherAbsence, Substitution, SubstitutionStatus, AbsenceReason
from app.models.attendance import AttendanceRecord, AttendanceStatus
from app.models.message import Message, MessageType
from app.models.grade import Grade, GradeType, Homework
from app.models.booking import RoomBooking, BookingStatus, SchoolEvent

__all__ = [
    "Base",
    "TimestampMixin",
    "School",
    "AcademicYear",
    "Term",
    "BellSchedule",
    "Period",
    "PeriodType",
    "Teacher",
    "EmploymentType",
    "Subject",
    "ClassGroup",
    "StudentGroup",
    "GroupType",
    "Room",
    "RoomType",
    "CurriculumEntry",
    "Constraint",
    "ConstraintType",
    "TargetType",
    "Timetable",
    "TimetableSlot",
    "TimetableStatus",
    "SolverStrategy",
    "User",
    "UserRole",
    "TeacherAbsence",
    "Substitution",
    "SubstitutionStatus",
    "AbsenceReason",
    "AttendanceRecord",
    "AttendanceStatus",
    "Message",
    "MessageType",
    "Grade",
    "GradeType",
    "Homework",
    "RoomBooking",
    "BookingStatus",
    "SchoolEvent",
]
