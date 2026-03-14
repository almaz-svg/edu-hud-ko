import os
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

current_file_dir = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(os.path.dirname(current_file_dir))
ENV_PATH = os.path.join(ROOT_DIR, '.env')

print(f'INFO: Ищем .env файл по пути: {ENV_PATH}')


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

    SECRET_KEY: str = 'dev_secret_key'
    ALGORITHM: str = 'HS256'
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    DATABASE_URL: str | None = None

    OPENAI_API_KEY: str | None = None
    OPENAI_MODEL: str = 'gpt-4o'

    SUPER_ADMIN_EMAIL: str | None = None
    SUPER_ADMIN_PASSWORD: str | None = None
    SUPER_ADMIN_FULL_NAME: str = 'Platform Super Admin'

    model_config = SettingsConfigDict(
        env_file=ENV_PATH,
        env_file_encoding='utf-8',
        extra='ignore',
    )

    @model_validator(mode='after')
    def assemble_db_connection(self):
        if self.DATABASE_URL:
            self.DATABASE_URL = normalize_database_url(self.DATABASE_URL)
            print('INFO: Config использует DATABASE_URL из окружения')
            return self

        if self.DB_USER and self.DB_HOST and self.DB_NAME:
            self.DATABASE_URL = (
                f'postgresql+asyncpg://{self.DB_USER}:{self.DB_PASSWORD}@'
                f'{self.DB_HOST}:{self.DB_PORT}/{self.DB_NAME}'
            )
            print(f'INFO: URL базы собран вручную. Хост: {self.DB_HOST}')
            return self

        print('ERROR: Переменные окружения не загрузились')
        print(f'   Проверьте файл: {ENV_PATH}')
        print(f'   Видит ли Python переменные? DB_HOST={self.DB_HOST}, DB_USER={self.DB_USER}')
        self.DATABASE_URL = 'postgresql+asyncpg://error:error@localhost/error'
        return self


settings = Settings()
