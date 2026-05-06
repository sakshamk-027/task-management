from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr

from app.models import ProjectRole
from app.projects.schemas import ProjectOut
from app.users.schemas import UserOut


class InvitationCreate(BaseModel):
    email: EmailStr
    role: ProjectRole = ProjectRole.member


class InvitationOut(BaseModel):
    """Invitation as seen by the invitee (their dashboard)."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    role: ProjectRole
    created_at: datetime
    project: ProjectOut
    inviter: UserOut


class ProjectInvitationOut(BaseModel):
    """Invitation as seen by an admin on the project's members panel."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    role: ProjectRole
    created_at: datetime
    invitee: UserOut
    inviter: UserOut
