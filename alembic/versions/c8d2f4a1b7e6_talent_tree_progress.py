"""Add persistent talent tree progress table.

Revision ID: c8d2f4a1b7e6
Revises: b4a5d1a9f2c3
Create Date: 2026-03-27
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "c8d2f4a1b7e6"
down_revision: Union[str, Sequence[str], None] = "b4a5d1a9f2c3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


talent_tree_progress_status = postgresql.ENUM(
    "available",
    "in_progress",
    "pending_review",
    "verified",
    "rejected",
    name="talenttreeprogressstatus",
    create_type=False,
)

talent_tree_proof_type = postgresql.ENUM(
    "test_result",
    "project_link",
    "certificate",
    "mentor_review",
    name="talenttreeprooftype",
    create_type=False,
)


def upgrade() -> None:
    talent_tree_progress_status.create(op.get_bind(), checkfirst=True)
    talent_tree_proof_type.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "user_talent_tree_progress",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("node_id", sa.String(), nullable=False),
        sa.Column("stage_id", sa.String(), nullable=False),
        sa.Column("node_title", sa.String(), nullable=True),
        sa.Column("node_category", sa.String(), nullable=True),
        sa.Column("status", talent_tree_progress_status, nullable=False, server_default="available"),
        sa.Column("progress_percentage", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("proof_method", talent_tree_proof_type, nullable=False, server_default="test_result"),
        sa.Column("proof_artifact", sa.String(), nullable=True),
        sa.Column("proof_metadata", sa.JSON(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("score", sa.Integer(), nullable=True),
        sa.Column("verified_by", sa.Integer(), nullable=True),
        sa.Column("verification_comment", sa.Text(), nullable=True),
        sa.Column("started_at", sa.String(), nullable=True),
        sa.Column("submitted_at", sa.String(), nullable=True),
        sa.Column("updated_at", sa.String(), nullable=True),
        sa.Column("verified_at", sa.String(), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["verified_by"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "node_id", name="uq_user_talent_tree_progress_user_node"),
    )
    op.create_index("ix_user_talent_tree_progress_id", "user_talent_tree_progress", ["id"])
    op.create_index("ix_user_talent_tree_progress_user_id", "user_talent_tree_progress", ["user_id"])
    op.create_index("ix_user_talent_tree_progress_node_id", "user_talent_tree_progress", ["node_id"])
    op.create_index("ix_user_talent_tree_progress_stage_id", "user_talent_tree_progress", ["stage_id"])


def downgrade() -> None:
    op.drop_index("ix_user_talent_tree_progress_stage_id", table_name="user_talent_tree_progress")
    op.drop_index("ix_user_talent_tree_progress_node_id", table_name="user_talent_tree_progress")
    op.drop_index("ix_user_talent_tree_progress_user_id", table_name="user_talent_tree_progress")
    op.drop_index("ix_user_talent_tree_progress_id", table_name="user_talent_tree_progress")
    op.drop_table("user_talent_tree_progress")

    talent_tree_proof_type.drop(op.get_bind(), checkfirst=True)
    talent_tree_progress_status.drop(op.get_bind(), checkfirst=True)
