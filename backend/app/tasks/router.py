from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.service import auth_service
from app.core.database import get_db
from app.models import ProjectMember, User
from app.projects.dependencies import get_membership, require_admin
from app.tasks.schemas import TaskCreate, TaskOut, TaskUpdate
from app.tasks.service import task_service

router = APIRouter(tags=["tasks"])


@router.get("/projects/{project_id}/tasks", response_model=list[TaskOut])
async def list_tasks(
    project_id: UUID,
    _: ProjectMember = Depends(get_membership),
    db: AsyncSession = Depends(get_db),
):
    return await task_service.list_for_project(project_id, db)


@router.post(
    "/projects/{project_id}/tasks",
    response_model=TaskOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_task(
    project_id: UUID,
    payload: TaskCreate,
    membership: ProjectMember = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    return await task_service.create(project_id, payload, membership, db)


@router.patch("/tasks/{task_id}", response_model=TaskOut)
async def update_task(
    task_id: UUID,
    payload: TaskUpdate,
    user: User = Depends(auth_service.get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await task_service.update(task_id, payload, user, db)


@router.delete("/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: UUID,
    user: User = Depends(auth_service.get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    await task_service.delete(task_id, user, db)
