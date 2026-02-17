FROM python:3.11-slim

# Переменные для Python
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# Устанавливаем системные зависимости и сразу чистим кэш (уменьшаем размер образа)
RUN apt-get update && apt-get install -y \
    build-essential \
    libpq-dev \
    netcat-traditional \
    && rm -rf /var/lib/apt/lists/*

# Установка Python-зависимостей
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Копируем код
COPY . .

# Копируем скрипт запуска и даем права
COPY start.sh .
RUN chmod +x start.sh

# Создаем не-root пользователя для безопасности
RUN adduser --disabled-password --gecos "" appuser
USER appuser

EXPOSE 8080

# Запускаем через наш скрипт
ENTRYPOINT ["./start.sh"]