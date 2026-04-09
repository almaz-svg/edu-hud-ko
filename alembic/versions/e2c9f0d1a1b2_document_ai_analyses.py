"""add document ai analyses table

Revision ID: e2c9f0d1a1b2
Revises: d1f7e2a4b6c8
Create Date: 2026-04-09
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'e2c9f0d1a1b2'
down_revision: Union[str, Sequence[str], None] = 'd1f7e2a4b6c8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'document_ai_analyses',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('source_url', sa.String(), nullable=True),
        sa.Column('original_filename', sa.String(), nullable=True),
        sa.Column('mime_type', sa.String(), nullable=True),
        sa.Column('document_type', sa.String(), nullable=False),
        sa.Column('status', sa.String(), nullable=False),
        sa.Column('extracted_text', sa.Text(), nullable=True),
        sa.Column('normalized_text', sa.Text(), nullable=True),
        sa.Column('pages_count', sa.Integer(), nullable=False),
        sa.Column('ocr_engine', sa.String(), nullable=True),
        sa.Column('ocr_confidence', sa.Float(), nullable=True),
        sa.Column('fields_json', sa.JSON(), nullable=True),
        sa.Column('verification_result_json', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.String(), nullable=True),
        sa.Column('updated_at', sa.String(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_document_ai_analyses_id'), 'document_ai_analyses', ['id'], unique=False)
    op.create_index(op.f('ix_document_ai_analyses_user_id'), 'document_ai_analyses', ['user_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_document_ai_analyses_user_id'), table_name='document_ai_analyses')
    op.drop_index(op.f('ix_document_ai_analyses_id'), table_name='document_ai_analyses')
    op.drop_table('document_ai_analyses')
