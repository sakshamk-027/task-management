"""add invitations

Adds the `invitations` table that powers the invite/accept flow:
admins create an invitation, the invitee sees it on their dashboard,
and only on accept do they become a project_member.

Revision ID: a4d2b1e7f803
Revises: c0ffee01a5e1
Create Date: 2026-05-05 00:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = "a4d2b1e7f803"
down_revision: Union[str, Sequence[str], None] = "c0ffee01a5e1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


# Reuse the existing project_role enum (created in c0ffee01a5e1).
project_role = postgresql.ENUM(
    "admin", "member", name="project_role", create_type=False
)


def upgrade() -> None:
    op.create_table(
        "invitations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "project_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("projects.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "invitee_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "inviter_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("role", project_role, nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.UniqueConstraint(
            "project_id", "invitee_id", name="uq_invitation_project_invitee"
        ),
    )
    op.create_index("ix_invitations_invitee_id", "invitations", ["invitee_id"])


def downgrade() -> None:
    op.drop_index("ix_invitations_invitee_id", table_name="invitations")
    op.drop_table("invitations")
