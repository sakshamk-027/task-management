import logging
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Project, ProjectMember, ProjectRole, User
from app.projects.schemas import (
    MemberRoleUpdate,
    ProjectCreate,
    ProjectUpdate,
    ProjectWithRole,
)

logger = logging.getLogger(__name__)


class ProjectService:
    async def list_for_user(self, user: User, db: AsyncSession) -> list[ProjectWithRole]:
        stmt = (
            select(Project, ProjectMember.role)
            .join(ProjectMember, ProjectMember.project_id == Project.id)
            .where(ProjectMember.user_id == user.id)
            .order_by(Project.created_at.desc())
        )
        rows = (await db.execute(stmt)).all()
        return [
            ProjectWithRole(
                id=p.id,
                name=p.name,
                description=p.description,
                owner_id=p.owner_id,
                created_at=p.created_at,
                updated_at=p.updated_at,
                role=role,
            )
            for p, role in rows
        ]

    async def create(
        self, payload: ProjectCreate, user: User, db: AsyncSession
    ) -> ProjectWithRole:
        project = Project(name=payload.name, description=payload.description, owner_id=user.id)
        db.add(project)
        await db.flush()
        db.add(ProjectMember(project_id=project.id, user_id=user.id, role=ProjectRole.admin))
        await db.commit()
        await db.refresh(project)
        logger.info("Project created id=%s by=%s", project.id, user.id)
        return ProjectWithRole(
            id=project.id,
            name=project.name,
            description=project.description,
            owner_id=project.owner_id,
            created_at=project.created_at,
            updated_at=project.updated_at,
            role=ProjectRole.admin,
        )

    async def get_with_role(
        self, project_id: UUID, role: ProjectRole, db: AsyncSession
    ) -> ProjectWithRole:
        project = await db.get(Project, project_id)
        if project is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
        return ProjectWithRole(
            id=project.id,
            name=project.name,
            description=project.description,
            owner_id=project.owner_id,
            created_at=project.created_at,
            updated_at=project.updated_at,
            role=role,
        )

    async def update(
        self, project_id: UUID, payload: ProjectUpdate, db: AsyncSession
    ) -> Project:
        project = await db.get(Project, project_id)
        if project is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
        for k, v in payload.model_dump(exclude_unset=True).items():
            setattr(project, k, v)
        await db.commit()
        await db.refresh(project)
        return project

    async def delete(
        self, project_id: UUID, membership: ProjectMember, db: AsyncSession
    ) -> None:
        project = await db.get(Project, project_id)
        if project is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
        if project.owner_id != membership.user_id:
            raise HTTPException(
                status.HTTP_403_FORBIDDEN, "Only the project owner can delete it"
            )
        await db.delete(project)
        await db.commit()
        logger.info("Project deleted id=%s by=%s", project_id, membership.user_id)

    async def list_members(
        self, project_id: UUID, db: AsyncSession
    ) -> list[ProjectMember]:
        stmt = (
            select(ProjectMember)
            .where(ProjectMember.project_id == project_id)
            .options(selectinload(ProjectMember.user))
            .order_by(ProjectMember.joined_at.asc())
        )
        return list((await db.scalars(stmt)).all())

    async def update_member_role(
        self, project_id: UUID, user_id: UUID, payload: MemberRoleUpdate, db: AsyncSession
    ) -> ProjectMember:
        project = await db.get(Project, project_id)
        if project and project.owner_id == user_id and payload.role != ProjectRole.admin:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "Cannot demote the project owner"
            )
        stmt = (
            select(ProjectMember)
            .where(
                ProjectMember.project_id == project_id, ProjectMember.user_id == user_id
            )
            .options(selectinload(ProjectMember.user))
        )
        member = (await db.execute(stmt)).scalar_one_or_none()
        if member is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")
        member.role = payload.role
        await db.commit()
        await db.refresh(member, ["user"])
        return member

    async def remove_member(
        self, project_id: UUID, user_id: UUID, db: AsyncSession
    ) -> None:
        project = await db.get(Project, project_id)
        if project and project.owner_id == user_id:
            raise HTTPException(
                status.HTTP_400_BAD_REQUEST, "Cannot remove the project owner"
            )
        member = await db.scalar(
            select(ProjectMember).where(
                ProjectMember.project_id == project_id, ProjectMember.user_id == user_id
            )
        )
        if member is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")
        await db.delete(member)
        await db.commit()


project_service = ProjectService()
