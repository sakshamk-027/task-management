import logging
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Project, ProjectMember, ProjectRole, Task, User
from app.tasks.schemas import TaskCreate, TaskUpdate

logger = logging.getLogger(__name__)

MEMBER_EDITABLE_FIELDS = {"status", "position"}


class TaskService:
    async def _ensure_assignee_in_project(
        self, db: AsyncSession, project_id: UUID, assignee_id: UUID | None
    ) -> None:
        if assignee_id is None:
            return
        exists = await db.scalar(
            select(ProjectMember.id).where(
                ProjectMember.project_id == project_id,
                ProjectMember.user_id == assignee_id,
            )
        )
        if exists is None:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "Assignee is not a member of this project"
            )

    async def _load(self, db: AsyncSession, task_id: UUID) -> Task:
        stmt = (
            select(Task)
            .where(Task.id == task_id)
            .options(selectinload(Task.assignee), selectinload(Task.creator))
        )
        task = (await db.execute(stmt)).scalar_one_or_none()
        if task is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
        return task

    async def list_for_project(self, project_id: UUID, db: AsyncSession) -> list[Task]:
        stmt = (
            select(Task)
            .where(Task.project_id == project_id)
            .options(selectinload(Task.assignee), selectinload(Task.creator))
            .order_by(Task.status, Task.position)
        )
        return list((await db.scalars(stmt)).all())

    async def create(
        self,
        project_id: UUID,
        payload: TaskCreate,
        membership: ProjectMember,
        db: AsyncSession,
    ) -> Task:
        project = await db.get(Project, project_id)
        if project is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
        await self._ensure_assignee_in_project(db, project_id, payload.assignee_id)

        last_pos = await db.scalar(
            select(Task.position)
            .where(Task.project_id == project_id, Task.status == payload.status)
            .order_by(Task.position.desc())
            .limit(1)
        )
        next_pos = (last_pos or 0.0) + 1024.0

        task = Task(
            project_id=project_id,
            title=payload.title,
            description=payload.description,
            status=payload.status,
            priority=payload.priority,
            assignee_id=payload.assignee_id,
            created_by=membership.user_id,
            due_date=payload.due_date,
            position=next_pos,
        )
        db.add(task)
        await db.commit()
        logger.info("Task created id=%s project=%s", task.id, project_id)
        return await self._load(db, task.id)

    async def update(
        self, task_id: UUID, payload: TaskUpdate, user: User, db: AsyncSession
    ) -> Task:
        task = await self._load(db, task_id)

        membership = await db.scalar(
            select(ProjectMember).where(
                ProjectMember.project_id == task.project_id,
                ProjectMember.user_id == user.id,
            )
        )
        if membership is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")

        data = payload.model_dump(exclude_unset=True)

        if membership.role != ProjectRole.admin:
            if task.assignee_id != user.id:
                raise HTTPException(
                    status.HTTP_403_FORBIDDEN,
                    "Members can only update tasks assigned to them",
                )
            forbidden = set(data.keys()) - MEMBER_EDITABLE_FIELDS
            if forbidden:
                raise HTTPException(
                    status.HTTP_403_FORBIDDEN,
                    f"Members can only change status/position. Forbidden: {sorted(forbidden)}",
                )

        if "assignee_id" in data:
            await self._ensure_assignee_in_project(db, task.project_id, data["assignee_id"])

        for k, v in data.items():
            setattr(task, k, v)
        await db.commit()
        return await self._load(db, task.id)

    async def delete(self, task_id: UUID, user: User, db: AsyncSession) -> None:
        task = await self._load(db, task_id)
        membership = await db.scalar(
            select(ProjectMember).where(
                ProjectMember.project_id == task.project_id,
                ProjectMember.user_id == user.id,
            )
        )
        if membership is None or membership.role != ProjectRole.admin:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Admin role required")
        await db.delete(task)
        await db.commit()


task_service = TaskService()
