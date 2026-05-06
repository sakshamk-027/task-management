from uuid import UUID

from fastapi import Depends, HTTPException, Path, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.service import auth_service
from app.core.database import get_db
from app.models import ProjectMember, ProjectRole, User


async def get_membership(
    project_id: UUID = Path(...),
    user: User = Depends(auth_service.get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ProjectMember:
    stmt = select(ProjectMember).where(
        ProjectMember.project_id == project_id,
        ProjectMember.user_id == user.id,
    )
    membership = (await db.execute(stmt)).scalar_one_or_none()
    if membership is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
    return membership


async def require_admin(
    membership: ProjectMember = Depends(get_membership),
) -> ProjectMember:
    if membership.role != ProjectRole.admin:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Admin role required")
    return membership
