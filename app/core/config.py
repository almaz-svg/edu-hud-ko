import os
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

current_file_dir = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(os.path.dirname(current_file_dir))
ENV_PATH = os.path.join(ROOT_DIR, '.env')


def normalize_database_url(url: str) -> str:
    if not url:
        return url

    if url.startswith('postgres://'):
        url = url.replace('postgres://', 'postgresql://', 1)

    parsed = urlsplit(url)
    scheme = parsed.scheme
    if scheme == 'postgresql':
        scheme = 'postgresql+asyncpg'

    query_params = parse_qsl(parsed.query, keep_blank_values=True)
    normalized_query: list[tuple[str, str]] = []
    ssl_value: str | None = None

    for key, value in query_params:
        if key == 'sslmode':
            ssl_value = value
            continue
        if key == 'channel_binding':
            continue
        normalized_query.append((key, value))

    if ssl_value and not any(key == 'ssl' for key, _ in normalized_query):
        normalized_query.append(('ssl', ssl_value))

    return urlunsplit(
        (scheme, parsed.netloc, parsed.path, urlencode(normalized_query), parsed.fragment)
    )


class Settings(BaseSettings):
    DB_USER: str | None = None
    DB_PASSWORD: str | None = None
    DB_HOST: str | None = None
    DB_PORT: str | None = None
    DB_NAME: str | None = None
    DB_POOL_SIZE: int = 20
    DB_MAX_OVERFLOW: int = 10

    # Read Replica (For scaling GET requests)
    READ_REPLICA_URL: str | None = None
    DB_POOL_TIMEOUT: int = 30
    DB_POOL_RECYCLE: int = 1800

    SECRET_KEY: str | None = None
    ALGORITHM: str = 'HS256'
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    DATABASE_URL: str | None = None
    SQL_ECHO: bool = False

    OPENAI_API_KEY: str | None = None
    OPENAI_MODEL: str = 'gpt-4o'

    AI_NLP_BASELINE_ENABLED: bool = False
    AI_RESUME_FILE_PARSE_ENABLED: bool = False
    AI_OCR_ENABLED: bool = False
    AI_DOCUMENT_VERIFY_ENABLED: bool = False
    AI_OCR_MAX_FILE_MB: int = 4
    AI_OCR_MAX_PAGES: int = 5

    SUPER_ADMIN_EMAIL: str | None = None
    SUPER_ADMIN_PASSWORD: str | None = None
    SUPER_ADMIN_FULL_NAME: str = 'Platform Super Admin'
    
    REDIS_URL: str = 'redis://localhost:6379'

    model_config = SettingsConfigDict(
        env_file=ENV_PATH,
        env_file_encoding='utf-8',
        extra='ignore',
    )

    @model_validator(mode='after')
    def validate_required_settings(self):
        secret_key = (self.SECRET_KEY or '').strip()
        if not secret_key or secret_key == 'dev_secret_key':
            raise ValueError('SECRET_KEY is required and must not use the insecure default value.')
        self.SECRET_KEY = secret_key

        if self.DATABASE_URL:
            self.DATABASE_URL = normalize_database_url(self.DATABASE_URL)
        if self.READ_REPLICA_URL:
            self.READ_REPLICA_URL = normalize_database_url(self.READ_REPLICA_URL)

        if self.DATABASE_URL:
            return self

        required_parts = [self.DB_USER, self.DB_PASSWORD, self.DB_HOST, self.DB_PORT, self.DB_NAME]
        if all(required_parts):
            self.DATABASE_URL = (
                f'postgresql+asyncpg://{self.DB_USER}:{self.DB_PASSWORD}@'
                f'{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}'
            )
            return self

        raise ValueError(
            'DATABASE_URL or DB_USER/DB_PASSWORD/DB_HOST/DB_PORT/DB_NAME must be configured. '
            f'Expected env file at: {ENV_PATH}'
        )


settings = Settings()
