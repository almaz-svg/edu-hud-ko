# University DataHub Backend

Backend API for `EduHub` / `University DataHub`.

## Requirements

- Python 3.11+
- PostgreSQL
- Optional: OpenAI API key for AI features

## Environment

Create `University_DataHub_Backend/.env` from `.env.example`.

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/university_db
SECRET_KEY=change-me-to-a-long-random-secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o
SUPER_ADMIN_EMAIL=admin@example.com
SUPER_ADMIN_PASSWORD=change-me
SUPER_ADMIN_FULL_NAME=Platform Super Admin
```

Important:

- `SECRET_KEY` is mandatory.
- Database configuration is mandatory.
- The app now fails fast if secure auth or DB settings are missing.

## Run

```bash
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Swagger:

- `http://localhost:8000/docs`

## Render Docker deploy

Backend deployment is now configured for Render Docker runtime instead of the native Python runtime.

Repository files involved:

- `render.yaml`
- `University_DataHub_Backend/Dockerfile`
- `University_DataHub_Backend/start.sh`

Important Render notes:

- The container listens on `0.0.0.0:$PORT`.
- If `PORT` is not set locally, startup falls back to `8080`.
- `start.sh` applies `alembic upgrade head` before starting `uvicorn`.
- Health check path is `/health`.

If you create the service manually in Render:

- Runtime: `Docker`
- Root Directory: `University_DataHub_Backend`
- Dockerfile Path: `./Dockerfile`
- Health Check Path: `/health`

Required environment variables on Render:

- `DATABASE_URL`
- `SECRET_KEY`
- `OPENAI_API_KEY` for AI features
- `SUPER_ADMIN_EMAIL`
- `SUPER_ADMIN_PASSWORD`

Optional environment variables:

- `SUPER_ADMIN_FULL_NAME`
- `OPENAI_MODEL`
- `AUTO_SYNC_ENABLED`
- `AUTO_ENRICH_ENABLED`

Note: the local `uploads/` directory inside a Render web service is ephemeral unless you attach persistent storage or move file storage to an external service.

## Product rules after P0

- Rating scale is unified to `0..5` across API and UI.
- Canonical comparison API is `POST /favorites/compare`.
- Canonical favorites API is under `/favorites/*`.
- Legacy compare/favorites routes inside `/universities/*` are considered deprecated and should not be used by new clients.
- AI chat/recommend/compare endpoints require authentication.
- All `resume-validator/*` endpoints require authentication.
- Resume validator verdict/export access is limited to the owner of the session.

## Main endpoints

### Auth

```http
POST /auth/register
POST /auth/login
GET  /auth/me
```

### Catalog

```http
GET /catalog/universities
GET /catalog/cities
GET /catalog/map
GET /catalog/stats
```

Supported catalog filters:

- `query`
- `city`
- `type`
- `institution_kind`
- `min_rating` and `max_rating` in range `0..5`
- `min_price`
- `max_price`
- `has_dormitory`
- `has_grants`
- `min_students`
- `degree`
- `sort_by`
- `sort_order`
- `page`
- `per_page`

### Universities

```http
GET    /universities/{id}
POST   /universities/
PATCH  /universities/{id}
DELETE /universities/{id}
```

### Favorites and comparison

```http
POST   /favorites/add/{id}
DELETE /favorites/remove/{id}
GET    /favorites/my
GET    /favorites/check/{id}
POST   /favorites/compare
POST   /favorites/compare-favorites
```

`POST /favorites/compare` is the canonical API for client integrations.
`POST /favorites/compare-favorites` remains a convenience endpoint for comparing the current favorites list.

`POST /favorites/compare` request body:

```json
{
  "university_ids": [1, 2, 3],
  "include_ai_analysis": false
}
```

These endpoints require `Authorization: Bearer <token>`.

### AI

```http
POST /ai/chat
POST /ai/recommend
POST /ai/compare
POST /ai/sync
POST /ai/admin/parse-text
```

Auth rules:

- `/ai/chat`, `/ai/recommend`, `/ai/compare` require a logged-in user.
- `/ai/sync` and `/ai/admin/parse-text` are admin-only.

### Resume validator

```http
POST /resume-validator/start
POST /resume-validator/answer
GET  /resume-validator/verdict/{session_id}
GET  /resume-validator/history
GET  /resume-validator/export/{session_id}
```

Auth rules:

- All resume validator endpoints require a logged-in user.
- `verdict` and `export` are available only to the owner of the session.
- Anonymous legacy sessions are no longer supported.

## Examples

### Catalog search

```bash
curl "http://localhost:8000/catalog/universities?city=Алматы&has_dormitory=true&min_rating=4.0"
curl "http://localhost:8000/catalog/universities?query=Satbayev"
curl "http://localhost:8000/catalog/universities?max_price=1500000"
```

### Login

```bash
curl -X POST "http://localhost:8000/auth/login" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "username=admin@university.kz&password=admin123"
```

### Compare institutions

```bash
curl -X POST "http://localhost:8000/favorites/compare" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d "{\"university_ids\": [1, 2, 3], \"include_ai_analysis\": false}"
```

### Resume validator verdict

```bash
curl "http://localhost:8000/resume-validator/verdict/12" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## Tests

Backend smoke tests added in:

- `tests/test_config.py`
- `tests/test_resume_validator_access.py`

Run:

```bash
pytest
```
