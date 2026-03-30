"""graduate analytics module

Revision ID: d1f7e2a4b6c8
Revises: c8d2f4a1b7e6
Create Date: 2026-03-30 13:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd1f7e2a4b6c8'
down_revision: Union[str, Sequence[str], None] = 'c8d2f4a1b7e6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'graduate_specialties',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('slug', sa.String(), nullable=False),
        sa.Column('source_slug', sa.String(), nullable=False),
        sa.Column('source_specialty_id', sa.Integer(), nullable=True),
        sa.Column('name_ru', sa.String(), nullable=False),
        sa.Column('name_kz', sa.String(), nullable=True),
        sa.Column('name_en', sa.String(), nullable=True),
        sa.Column('education_level', sa.String(), nullable=False),
        sa.Column('direction_key', sa.String(), nullable=True),
        sa.Column('direction_slug', sa.String(), nullable=True),
        sa.Column('direction_name', sa.String(), nullable=True),
        sa.Column('summary', sa.Text(), nullable=True),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('career_outlook', sa.Text(), nullable=True),
        sa.Column('source_url', sa.String(), nullable=False),
        sa.Column('institutions_source_url', sa.String(), nullable=True),
        sa.Column('institutions_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('cities_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('matched_institutions_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('average_employment_rate', sa.Float(), nullable=True),
        sa.Column('average_students_count', sa.Integer(), nullable=True),
        sa.Column('last_synced_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('slug'),
    )
    op.create_index(op.f('ix_graduate_specialties_id'), 'graduate_specialties', ['id'], unique=False)
    op.create_index(op.f('ix_graduate_specialties_slug'), 'graduate_specialties', ['slug'], unique=False)
    op.create_index(op.f('ix_graduate_specialties_source_slug'), 'graduate_specialties', ['source_slug'], unique=False)
    op.create_index(op.f('ix_graduate_specialties_source_specialty_id'), 'graduate_specialties', ['source_specialty_id'], unique=False)
    op.create_index(op.f('ix_graduate_specialties_name_ru'), 'graduate_specialties', ['name_ru'], unique=False)
    op.create_index(op.f('ix_graduate_specialties_education_level'), 'graduate_specialties', ['education_level'], unique=False)
    op.create_index(op.f('ix_graduate_specialties_direction_key'), 'graduate_specialties', ['direction_key'], unique=False)
    op.create_index(op.f('ix_graduate_specialties_direction_slug'), 'graduate_specialties', ['direction_slug'], unique=False)

    op.create_table(
        'graduate_specialty_institutions',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('specialty_id', sa.Integer(), nullable=False),
        sa.Column('university_id', sa.Integer(), nullable=True),
        sa.Column('institution_name', sa.String(), nullable=False),
        sa.Column('institution_city', sa.String(), nullable=True),
        sa.Column('institution_kind', sa.String(), nullable=True),
        sa.Column('source_record_url', sa.String(), nullable=True),
        sa.Column('source_logo_url', sa.String(), nullable=True),
        sa.Column('website_snapshot', sa.String(), nullable=True),
        sa.Column('total_students_snapshot', sa.Integer(), nullable=True),
        sa.Column('employment_rate_snapshot', sa.Float(), nullable=True),
        sa.Column('rating_snapshot', sa.Float(), nullable=True),
        sa.Column('programs_count_snapshot', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.ForeignKeyConstraint(['specialty_id'], ['graduate_specialties.id']),
        sa.ForeignKeyConstraint(['university_id'], ['universities.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('specialty_id', 'source_record_url', name='uq_graduate_specialty_source_record'),
    )
    op.create_index(op.f('ix_graduate_specialty_institutions_id'), 'graduate_specialty_institutions', ['id'], unique=False)
    op.create_index(op.f('ix_graduate_specialty_institutions_specialty_id'), 'graduate_specialty_institutions', ['specialty_id'], unique=False)
    op.create_index(op.f('ix_graduate_specialty_institutions_university_id'), 'graduate_specialty_institutions', ['university_id'], unique=False)
    op.create_index(op.f('ix_graduate_specialty_institutions_institution_name'), 'graduate_specialty_institutions', ['institution_name'], unique=False)
    op.create_index(op.f('ix_graduate_specialty_institutions_institution_city'), 'graduate_specialty_institutions', ['institution_city'], unique=False)
    op.create_index(op.f('ix_graduate_specialty_institutions_institution_kind'), 'graduate_specialty_institutions', ['institution_kind'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_graduate_specialty_institutions_institution_kind'), table_name='graduate_specialty_institutions')
    op.drop_index(op.f('ix_graduate_specialty_institutions_institution_city'), table_name='graduate_specialty_institutions')
    op.drop_index(op.f('ix_graduate_specialty_institutions_institution_name'), table_name='graduate_specialty_institutions')
    op.drop_index(op.f('ix_graduate_specialty_institutions_university_id'), table_name='graduate_specialty_institutions')
    op.drop_index(op.f('ix_graduate_specialty_institutions_specialty_id'), table_name='graduate_specialty_institutions')
    op.drop_index(op.f('ix_graduate_specialty_institutions_id'), table_name='graduate_specialty_institutions')
    op.drop_table('graduate_specialty_institutions')

    op.drop_index(op.f('ix_graduate_specialties_direction_slug'), table_name='graduate_specialties')
    op.drop_index(op.f('ix_graduate_specialties_direction_key'), table_name='graduate_specialties')
    op.drop_index(op.f('ix_graduate_specialties_education_level'), table_name='graduate_specialties')
    op.drop_index(op.f('ix_graduate_specialties_name_ru'), table_name='graduate_specialties')
    op.drop_index(op.f('ix_graduate_specialties_source_specialty_id'), table_name='graduate_specialties')
    op.drop_index(op.f('ix_graduate_specialties_source_slug'), table_name='graduate_specialties')
    op.drop_index(op.f('ix_graduate_specialties_slug'), table_name='graduate_specialties')
    op.drop_index(op.f('ix_graduate_specialties_id'), table_name='graduate_specialties')
    op.drop_table('graduate_specialties')
