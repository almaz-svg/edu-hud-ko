# University DataHub Frontend

Frontend-сервис платформы `Full_Project_DataHub`.

Подробная документация по маршрутам, провайдерам и интеграции с backend находится в корневом каталоге `docs/`. Этот файл оставлен как краткая инструкция именно по frontend-сервису.

## Стек

- React 19
- React Router
- TanStack Query
- Axios
- Vite
- Tailwind CSS
- Vitest

## Быстрый запуск

```powershell
npm install
npm run dev
```

По умолчанию приложение открывается на:

- `http://localhost:5173`

## Переменные окружения

Нужно создать `University_DataHub_Frontend/.env`:

```env
VITE_API_URL=http://localhost:8080
VITE_GOOGLE_MAPS_API_KEY=
```

Примечание:

- fallback в клиентском коде указывает на `http://localhost:8000`, но для текущего backend в этом репозитории нужно явно задавать `8080`.

## Основные маршруты

Публичные:

- `/`
- `/landing`
- `/login`
- `/register`

Защищенные:

- `/home`
- `/profile`
- `/catalog`
- `/university/:id`
- `/compare`
- `/favorites`
- `/ai-chat`
- `/career-guide`
- `/career-analytics`
- `/graduate-analytics`
- `/graduate-analytics/:slug`
- `/career-validator`
- `/talent-tree`

Административные:

- `/admin`
- `/admin/ai-sync`
- `/admin/talent-tree-review`
- `/admin/users`

## Сборка

```powershell
npm run build
```

Локальный preview:

```powershell
npm run preview
```

## Docker

В сервисе есть `Dockerfile`, но перед production build нужно проверить конфигурацию Nginx:

- Dockerfile ожидает `nginx.conf`
- в репозитории сейчас лежит `ngnix.config`

Пока это не согласовано, production-сборку через этот Dockerfile нельзя считать проверенной.

## Документация

- `../docs/frontend-architecture.md`
- `../docs/backend-api.md`
- `../docs/env-and-integrations.md`
- `../docs/deployment.md`

## Тесты

```powershell
npm test
```
