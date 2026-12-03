# Этап 1: Сборка (Builder)
FROM node:22-alpine AS builder

WORKDIR /app

# Копируем только файлы зависимостей для кэширования слоев
COPY package.json package-lock.json ./

# Используем ci вместо install для чистого окружения
RUN npm ci

COPY . .

# Собираем проект. Важно: VITE_API_URL должен быть доступен здесь, если он "запекается" в билд
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# Этап 2: Продакшен (Nginx)
FROM nginx:alpine

# Копируем конфиг nginx (см. ниже)
COPY ngnix.config /etc/nginx/conf.d/default.conf

# Копируем собранные файлы из этапа builder в папку nginx
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]