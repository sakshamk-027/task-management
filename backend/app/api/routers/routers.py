from fastapi import APIRouter

from app.auth.router import router as auth_router
from app.invitations.router import router as invitations_router
from app.projects.router import router as projects_router
from app.tasks.router import router as tasks_router
from app.users.router import router as users_router


api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(users_router)
api_router.include_router(projects_router)
api_router.include_router(tasks_router)
api_router.include_router(invitations_router)
