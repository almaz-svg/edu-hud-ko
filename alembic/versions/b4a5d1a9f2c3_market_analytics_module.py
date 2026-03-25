"""market analytics module

Revision ID: b4a5d1a9f2c3
Revises: ae01280e01d9
Create Date: 2026-03-24 18:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b4a5d1a9f2c3'
down_revision: Union[str, Sequence[str], None] = 'ae01280e01d9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        'analytics_cities',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('slug', sa.String(), nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('name_ru', sa.String(), nullable=False),
        sa.Column('name_kz', sa.String(), nullable=True),
        sa.Column('name_en', sa.String(), nullable=True),
        sa.Column('hh_area_id', sa.Integer(), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('hh_area_id'),
        sa.UniqueConstraint('slug'),
    )
    op.create_index(op.f('ix_analytics_cities_id'), 'analytics_cities', ['id'], unique=False)
    op.create_index(op.f('ix_analytics_cities_name'), 'analytics_cities', ['name'], unique=False)
    op.create_index(op.f('ix_analytics_cities_slug'), 'analytics_cities', ['slug'], unique=False)

    op.create_table(
        'profession_categories',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('slug', sa.String(), nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('name_ru', sa.String(), nullable=False),
        sa.Column('name_kz', sa.String(), nullable=True),
        sa.Column('name_en', sa.String(), nullable=True),
        sa.Column('search_query', sa.String(), nullable=False),
        sa.Column('market_cluster', sa.String(), nullable=False, server_default='general'),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('slug'),
    )
    op.create_index(op.f('ix_profession_categories_id'), 'profession_categories', ['id'], unique=False)
    op.create_index(op.f('ix_profession_categories_name'), 'profession_categories', ['name'], unique=False)
    op.create_index(op.f('ix_profession_categories_slug'), 'profession_categories', ['slug'], unique=False)

    op.create_table(
        'market_forecasts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('profession_id', sa.Integer(), nullable=False),
        sa.Column('city_id', sa.Integer(), nullable=True),
        sa.Column('average_salary', sa.Float(), nullable=True),
        sa.Column('median_salary', sa.Float(), nullable=True),
        sa.Column('min_salary', sa.Float(), nullable=True),
        sa.Column('max_salary', sa.Float(), nullable=True),
        sa.Column('vacancies_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('demand_index', sa.Float(), nullable=False, server_default='1'),
        sa.Column('competition_index', sa.Float(), nullable=False, server_default='1'),
        sa.Column('source_label', sa.String(), nullable=True),
        sa.Column('source_notes', sa.Text(), nullable=True),
        sa.Column('snapshot_date', sa.Date(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.ForeignKeyConstraint(['city_id'], ['analytics_cities.id']),
        sa.ForeignKeyConstraint(['profession_id'], ['profession_categories.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_market_forecasts_city_id'), 'market_forecasts', ['city_id'], unique=False)
    op.create_index(op.f('ix_market_forecasts_id'), 'market_forecasts', ['id'], unique=False)
    op.create_index(op.f('ix_market_forecasts_profession_id'), 'market_forecasts', ['profession_id'], unique=False)
    op.create_index(op.f('ix_market_forecasts_snapshot_date'), 'market_forecasts', ['snapshot_date'], unique=False)

    op.create_table(
        'profession_skills',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('profession_id', sa.Integer(), nullable=False),
        sa.Column('city_id', sa.Integer(), nullable=True),
        sa.Column('snapshot_date', sa.Date(), nullable=False),
        sa.Column('skill_name', sa.String(), nullable=False),
        sa.Column('mention_percentage', sa.Float(), nullable=False, server_default='0'),
        sa.Column('source_label', sa.String(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('CURRENT_TIMESTAMP')),
        sa.ForeignKeyConstraint(['city_id'], ['analytics_cities.id']),
        sa.ForeignKeyConstraint(['profession_id'], ['profession_categories.id']),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_profession_skills_city_id'), 'profession_skills', ['city_id'], unique=False)
    op.create_index(op.f('ix_profession_skills_id'), 'profession_skills', ['id'], unique=False)
    op.create_index(op.f('ix_profession_skills_profession_id'), 'profession_skills', ['profession_id'], unique=False)
    op.create_index(op.f('ix_profession_skills_skill_name'), 'profession_skills', ['skill_name'], unique=False)
    op.create_index(op.f('ix_profession_skills_snapshot_date'), 'profession_skills', ['snapshot_date'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_profession_skills_snapshot_date'), table_name='profession_skills')
    op.drop_index(op.f('ix_profession_skills_skill_name'), table_name='profession_skills')
    op.drop_index(op.f('ix_profession_skills_profession_id'), table_name='profession_skills')
    op.drop_index(op.f('ix_profession_skills_id'), table_name='profession_skills')
    op.drop_index(op.f('ix_profession_skills_city_id'), table_name='profession_skills')
    op.drop_table('profession_skills')

    op.drop_index(op.f('ix_market_forecasts_snapshot_date'), table_name='market_forecasts')
    op.drop_index(op.f('ix_market_forecasts_profession_id'), table_name='market_forecasts')
    op.drop_index(op.f('ix_market_forecasts_id'), table_name='market_forecasts')
    op.drop_index(op.f('ix_market_forecasts_city_id'), table_name='market_forecasts')
    op.drop_table('market_forecasts')

    op.drop_index(op.f('ix_profession_categories_slug'), table_name='profession_categories')
    op.drop_index(op.f('ix_profession_categories_name'), table_name='profession_categories')
    op.drop_index(op.f('ix_profession_categories_id'), table_name='profession_categories')
    op.drop_table('profession_categories')

    op.drop_index(op.f('ix_analytics_cities_slug'), table_name='analytics_cities')
    op.drop_index(op.f('ix_analytics_cities_name'), table_name='analytics_cities')
    op.drop_index(op.f('ix_analytics_cities_id'), table_name='analytics_cities')
    op.drop_table('analytics_cities')
