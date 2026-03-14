"""add super admin role

Revision ID: 8c1d9d6b5f2a
Revises: 3ff488dbadbb
Create Date: 2026-03-15 15:10:00.000000

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = '8c1d9d6b5f2a'
down_revision: Union[str, Sequence[str], None] = '3ff488dbadbb'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE roleenum ADD VALUE IF NOT EXISTS 'SUPER_ADMIN'")


def downgrade() -> None:
    # PostgreSQL does not support removing enum values safely in place.
    pass
