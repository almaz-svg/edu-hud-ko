#!/bin/sh

# Останавливаем скрипт при любой ошибке
set -e

echo "🚀 Применяем миграции базы данных..."
alembic upgrade head

echo "🔥 Запускаем сервер..."
# Запускаем uvicorn на 0.0.0.0, порт 8080 (как у тебя в коде)
exec uvicorn app.main:app --host 0.0.0.0 --port 8080