"""add college and residency degree types

Revision ID: 9f1a2c7b4d8e
Revises: 8c1d9d6b5f2a
Create Date: 2026-03-15 18:10:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = '9f1a2c7b4d8e'
down_revision: Union[str, Sequence[str], None] = '8c1d9d6b5f2a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE degreetype ADD VALUE IF NOT EXISTS 'COLLEGE'")
        op.execute("ALTER TYPE degreetype ADD VALUE IF NOT EXISTS 'RESIDENCY'")


def downgrade() -> None:
    # PostgreSQL does not support removing enum values safely in place.
    pass
