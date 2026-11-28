from fastapi import APIRouter

from app.api.v1 import (
    auth, schools, teachers, subjects, classes, rooms, constraints, timetables,
    academic_years, bell_schedules, curriculum, substitutions, attendance, grades, messages,
    bookings, events,
)

api_v1_router = APIRouter(prefix="/api/v1")

api_v1_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_v1_router.include_router(schools.router, prefix="/schools", tags=["schools"])
api_v1_router.include_router(teachers.router, prefix="/teachers", tags=["teachers"])
api_v1_router.include_router(subjects.router, prefix="/subjects", tags=["subjects"])
api_v1_router.include_router(classes.router, prefix="/classes", tags=["classes"])
api_v1_router.include_router(rooms.router, prefix="/rooms", tags=["rooms"])
api_v1_router.include_router(constraints.router, prefix="/constraints", tags=["constraints"])
api_v1_router.include_router(timetables.router, prefix="/timetables", tags=["timetables"])
api_v1_router.include_router(academic_years.router, prefix="/academic-years", tags=["academic-years"])
api_v1_router.include_router(bell_schedules.router, prefix="/bell-schedules", tags=["bell-schedules"])
api_v1_router.include_router(curriculum.router, prefix="/curriculum", tags=["curriculum"])
api_v1_router.include_router(substitutions.router, prefix="/substitutions", tags=["substitutions"])
api_v1_router.include_router(attendance.router, prefix="/attendance", tags=["attendance"])
api_v1_router.include_router(grades.router, prefix="/grades", tags=["grades"])
api_v1_router.include_router(messages.router, prefix="/messages", tags=["messages"])
api_v1_router.include_router(bookings.router, prefix="/bookings", tags=["bookings"])
api_v1_router.include_router(events.router, prefix="/events", tags=["events"])
