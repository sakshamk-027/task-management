import logging
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.invitations.schemas import InvitationCreate
from app.models import Invitation, Project, ProjectMember, User

logger = logging.getLogger(__name__)


class InvitationService:
    async def create(
        self,
        project_id: UUID,
        payload: InvitationCreate,
        inviter: User,
        db: AsyncSession,
    ) -> Invitation:
        target = await db.scalar(select(User).where(User.email == payload.email.lower()))
        if target is None:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                "No user with that email is registered. Ask them to sign up first.",
            )
        if target.id == inviter.id:
            raise HTTPException(status.HTTP_400_BAD_REQUEST, "You can't invite yourself")

        already_member = await db.scalar(
            select(ProjectMember.id).where(
                ProjectMember.project_id == project_id,
                ProjectMember.user_id == target.id,
            )
        )
        if already_member:
            raise HTTPException(
                status.HTTP_409_CONFLICT, "That user is already a member of this project"
            )

        existing = await db.scalar(
            select(Invitation).where(
                Invitation.project_id == project_id,
                Invitation.invitee_id == target.id,
            )
        )
        if existing:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "An invitation is already pending for that user",
            )

        invitation = Invitation(
            project_id=project_id,
            invitee_id=target.id,
            inviter_id=inviter.id,
            role=payload.role,
        )
        db.add(invitation)
        await db.commit()
        loaded = await self._load(invitation.id, db)
        logger.info(
            "Invitation sent id=%s project=%s invitee=%s",
            invitation.id,
            project_id,
            target.id,
        )
        return loaded

    async def _load(self, invitation_id: UUID, db: AsyncSession) -> Invitation:
        stmt = (
            select(Invitation)
            .where(Invitation.id == invitation_id)
            .options(
                selectinload(Invitation.project),
                selectinload(Invitation.invitee),
                selectinload(Invitation.inviter),
            )
        )
        invitation = (await db.execute(stmt)).scalar_one_or_none()
        if invitation is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Invitation not found")
        return invitation

    async def list_for_user(self, user: User, db: AsyncSession) -> list[Invitation]:
        stmt = (
            select(Invitation)
            .where(Invitation.invitee_id == user.id)
            .options(
                selectinload(Invitation.project),
                selectinload(Invitation.invitee),
                selectinload(Invitation.inviter),
            )
            .order_by(Invitation.created_at.desc())
        )
        return list((await db.scalars(stmt)).all())

    async def list_for_project(
        self, project_id: UUID, db: AsyncSession
    ) -> list[Invitation]:
        stmt = (
            select(Invitation)
            .where(Invitation.project_id == project_id)
            .options(
                selectinload(Invitation.invitee),
                selectinload(Invitation.inviter),
            )
            .order_by(Invitation.created_at.desc())
        )
        return list((await db.scalars(stmt)).all())

    async def accept(
        self, invitation_id: UUID, user: User, db: AsyncSession
    ) -> Project:
        invitation = await self._load(invitation_id, db)
        if invitation.invitee_id != user.id:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "This invitation is not for you")

        already_member = await db.scalar(
            select(ProjectMember.id).where(
                ProjectMember.project_id == invitation.project_id,
                ProjectMember.user_id == user.id,
            )
        )
        if not already_member:
            db.add(
                ProjectMember(
                    project_id=invitation.project_id,
                    user_id=user.id,
                    role=invitation.role,
                )
            )
        project = invitation.project
        await db.delete(invitation)
        await db.commit()
        logger.info(
            "Invitation accepted id=%s project=%s user=%s",
            invitation_id,
            project.id,
            user.id,
        )
        return project

    async def decline(
        self, invitation_id: UUID, user: User, db: AsyncSession
    ) -> None:
        invitation = await self._load(invitation_id, db)
        if invitation.invitee_id != user.id:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "This invitation is not for you")
        await db.delete(invitation)
        await db.commit()
        logger.info(
            "Invitation declined id=%s user=%s", invitation_id, user.id
        )

    async def cancel(
        self, project_id: UUID, invitation_id: UUID, db: AsyncSession
    ) -> None:
        """Admin cancels a pending invitation on their project."""
        invitation = await self._load(invitation_id, db)
        if invitation.project_id != project_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Invitation not found")
        await db.delete(invitation)
        await db.commit()


invitation_service = InvitationService()
