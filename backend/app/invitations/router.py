from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.service import auth_service
from app.core.database import get_db
from app.invitations.schemas import (
    InvitationCreate,
    InvitationOut,
    ProjectInvitationOut,
)
from app.invitations.service import invitation_service
from app.models import ProjectMember, User
from app.projects.dependencies import get_membership, require_admin
from app.projects.schemas import ProjectWithRole

router = APIRouter(tags=["invitations"])


# ----- Per-project (admin-facing) -----------------------------------------


@router.post(
    "/projects/{project_id}/invitations",
    response_model=InvitationOut,
    status_code=status.HTTP_201_CREATED,
)
async def send_invitation(
    project_id: UUID,
    payload: InvitationCreate,
    membership: ProjectMember = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
    inviter: User = Depends(auth_service.get_current_user),
):
    return await invitation_service.create(project_id, payload, inviter, db)


@router.get(
    "/projects/{project_id}/invitations",
    response_model=list[ProjectInvitationOut],
)
async def list_project_invitations(
    project_id: UUID,
    _: ProjectMember = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    return await invitation_service.list_for_project(project_id, db)


@router.delete(
    "/projects/{project_id}/invitations/{invitation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def cancel_invitation(
    project_id: UUID,
    invitation_id: UUID,
    _: ProjectMember = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> None:
    await invitation_service.cancel(project_id, invitation_id, db)


# ----- Per-user (invitee-facing) ------------------------------------------


@router.get("/invitations", response_model=list[InvitationOut])
async def my_invitations(
    user: User = Depends(auth_service.get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await invitation_service.list_for_user(user, db)


@router.post("/invitations/{invitation_id}/accept", response_model=ProjectWithRole)
async def accept_invitation(
    invitation_id: UUID,
    user: User = Depends(auth_service.get_current_user),
    db: AsyncSession = Depends(get_db),
) -> ProjectWithRole:
    project = await invitation_service.accept(invitation_id, user, db)
    # The invitation has been deleted and a ProjectMember row created — return
    # the project with the role the user just got.
    membership = await db.scalar(
        select(ProjectMember).where(
            ProjectMember.project_id == project.id,
            ProjectMember.user_id == user.id,
        )
    )
    return ProjectWithRole(
        id=project.id,
        name=project.name,
        description=project.description,
        owner_id=project.owner_id,
        created_at=project.created_at,
        updated_at=project.updated_at,
        role=membership.role,
    )


@router.post(
    "/invitations/{invitation_id}/decline", status_code=status.HTTP_204_NO_CONTENT
)
async def decline_invitation(
    invitation_id: UUID,
    user: User = Depends(auth_service.get_current_user),
    db: AsyncSession = Depends(get_db),
) -> None:
    await invitation_service.decline(invitation_id, user, db)
