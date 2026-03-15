#!/bin/sh

set -e

PORT="${PORT:-8080}"

echo "Applying database migrations..."
alembic upgrade head

echo "Starting server on port ${PORT}..."
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT}"
