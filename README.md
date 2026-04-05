# University DataHub Backend

Backend-сервис платформы `Full_Project_DataHub`.

Источник истины по архитектуре и интеграции находится в корневом каталоге `docs/`. Этот `README` нужен как краткая инструкция по запуску именно backend-сервиса.

## Что делает сервис

Backend отвечает за:

- аутентификацию и роли;
- каталог вузов и колледжей;
- избранное и сравнение;
- AI-функции;
- карьерный тест и валидатор карьеры;
- дерево талантов и skill-модуль;
- аналитику рынка труда и аналитику выпускников;
- админские ETL-процессы;
- загрузку файлов.

## Требования

- Python 3.11+
- PostgreSQL
- заполненный `.env`

## Быстрый запуск

```powershell
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8080
```

Swagger:

- `http://localhost:8080/docs`

Health:

- `http://localhost:8080/health`

## Docker

Локальный compose-файл:

- `University_DataHub_Backend/docker-compose.yml`

Запуск:

```powershell
docker compose -f University_DataHub_Backend/docker-compose.yml up --build
```

Примечание:

- текущий `docker-compose.yml` использует пути относительно корня репозитория, поэтому запускать его нужно из корня проекта.

## Обязательные переменные окружения

- `DATABASE_URL` или полный набор `DB_USER/DB_PASSWORD/DB_HOST/DB_PORT/DB_NAME`
- `SECRET_KEY`

## Важные дополнительные переменные

- `OPENAI_API_KEY`
- `OPENAI_MODEL`
- `SUPER_ADMIN_EMAIL`
- `SUPER_ADMIN_PASSWORD`
- `SUPER_ADMIN_FULL_NAME`
- `AUTO_SYNC_ENABLED`
- `AUTO_ENRICH_ENABLED`

Подробности:

- `../docs/env-and-integrations.md`

## Канонические API-модули

- каталог: `/catalog/*`
- избранное и сравнение: `/favorites/*`
- AI: `/ai/*`
- карьера: `/career/*`
- валидатор карьеры: `/resume-validator/*`
- навыки и talent tree: `/skills/*`
- аналитика: `/analytics/*`, `/graduate-analytics/*`
- admin: `/admin/*`

## Документация

- `../docs/architecture.md`
- `../docs/backend-api.md`
- `../docs/database.md`
- `../docs/data-pipelines.md`
- `../docs/deployment.md`

## Тесты

```powershell
pytest
```
