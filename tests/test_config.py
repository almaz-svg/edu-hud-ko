import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_settings_require_secret_key():
    with pytest.raises(ValidationError):
        Settings(SECRET_KEY='', DATABASE_URL='postgresql://user:pass@localhost:5432/db')


def test_settings_normalize_database_url():
    settings = Settings(
        SECRET_KEY='test-secret-key',
        DATABASE_URL='postgres://user:pass@localhost:5432/db?sslmode=require',
    )

    assert settings.DATABASE_URL == 'postgresql+asyncpg://user:pass@localhost:5432/db?ssl=require'
