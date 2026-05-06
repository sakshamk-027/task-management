from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.service import auth_service
from app.core.database import get_db
from app.models import ProjectMember, User
from app.projects.dependencies import get_membership, require_admin
from app.projects.schemas import (
    MemberOut,
    MemberRoleUpdate,
    ProjectCreate,
    ProjectOut,
    ProjectUpdate,
    ProjectWithRole,
)
from app.projects.service import project_service

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=list[ProjectWithRole])
async def list_projects(
    user: User = Depends(auth_service.get_current_user),
    db: AsyncSession = Depends(get_db),
) -> list[ProjectWithRole]:
    return await project_service.list_for_user(user, db)


@router.post("", response_model=ProjectWithRole, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreate,
    user: User = Depends(auth_service.get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ProjectWithRole:
    return await project_service.create(payload, user, db)


@router.get("/{project_id}", response_model=ProjectWithRole)
async def get_project(
    project_id: UUID,
    membership: ProjectMember = Depends(get_membership),
    db: AsyncSession = Depends(get_db),
) -> ProjectWithRole:
    return await project_service.get_with_role(project_id, membership.role, db)


@router.patch("/{project_id}", response_model=ProjectOut)
async def update_project(
    project_id: UUID,
    payload: ProjectUpdate,
    _: ProjectMember = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    return await project_service.update(project_id, payload, db)


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_project(
    project_id: UUID,
    membership: ProjectMember = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> None:
    await project_service.delete(project_id, membership, db)


@router.get("/{project_id}/members", response_model=list[MemberOut])
async def list_members(
    project_id: UUID,
    _: ProjectMember = Depends(get_membership),
    db: AsyncSession = Depends(get_db),
):
    return await project_service.list_members(project_id, db)


@router.patch("/{project_id}/members/{user_id}", response_model=MemberOut)
async def update_member_role(
    project_id: UUID,
    user_id: UUID,
    payload: MemberRoleUpdate,
    _: ProjectMember = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    return await project_service.update_member_role(project_id, user_id, payload, db)


@router.delete(
    "/{project_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def remove_member(
    project_id: UUID,
    user_id: UUID,
    _: ProjectMember = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> None:
    await project_service.remove_member(project_id, user_id, db)
