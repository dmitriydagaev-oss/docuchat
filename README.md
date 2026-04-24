# DocuChat

AI-ассистент по документам через Telegram. Загружаешь PDF или DOCX — задаёшь вопросы по документу.

## Стек

- Node.js 20, Fastify, JavaScript ES Modules
- PostgreSQL 16 + pgvector (векторный поиск)
- Drizzle ORM
- Redis + BullMQ (очередь обработки)
- grammy (Telegram Bot API)
- Google Gemini API (embeddings + chat)
- pdf-parse, mammoth (парсинг документов)
- Docker Compose

## Быстрый старт

### 1. Скопируй .env

```bash
cp .env.example .env
```

### 2. Заполни .env

Обязательные поля:
```
TELEGRAM_BOT_TOKEN=  # получи у @BotFather
GEMINI_API_KEY=      # console.cloud.google.com → Gemini API
PUBLIC_WEBHOOK_URL=  # публичный URL твоего сервера (ngrok и т.п.)
```

Необязательные (есть дефолты):
```
TELEGRAM_WEBHOOK_SECRET=any-random-string  # для защиты webhook
```

### 3. Подними Postgres + Redis

```bash
docker compose up -d
```

Подождать healthcheck:
```bash
docker compose ps
```

### 4. Примени миграции

```bash
npm run db:migrate
```

Это создаст таблицы `users`, `documents`, `chunks` и включит pgvector.

### 5. Запусти сервер

```bash
npm run dev        # с авто-перезагрузкой
# или
npm start          # production
```

### 6. Запусти worker (отдельный терминал)

```bash
npm run worker
```

### 7. Установи Telegram webhook

```bash
npm run telegram:set-webhook
```

Требует заполненных `TELEGRAM_BOT_TOKEN` и `PUBLIC_WEBHOOK_URL` в `.env`.

Для локальной разработки используй [ngrok](https://ngrok.com):
```bash
ngrok http 3000
# затем вставь https://xxxx.ngrok.io в PUBLIC_WEBHOOK_URL
```

## Проверка

```bash
curl http://localhost:3000/health
# → {"status":"ok","service":"docuchat","timestamp":"..."}
```

## MVP flow

1. Пользователь отправляет PDF/DOCX в Telegram
2. Бот скачивает файл → создаёт запись в `documents` → ставит задачу в очередь
3. Worker подхватывает задачу → парсит документ → нарезает на чанки → создаёт embeddings через Gemini → сохраняет в `chunks` (pgvector)
4. Статус документа становится `ready`
5. Пользователь задаёт вопрос текстом
6. Бот делает embedding вопроса → ищет похожие чанки через cosine distance → отправляет контекст + вопрос в Gemini → возвращает ответ с источниками

## Скрипты

| Команда | Описание |
|---|---|
| `npm run dev` | Сервер с авто-перезагрузкой |
| `npm start` | Сервер |
| `npm run worker` | Worker для обработки документов |
| `npm run db:migrate` | Применить миграции |
| `npm run db:generate` | Генерировать миграции из schema (drizzle-kit) |
| `npm run telegram:set-webhook` | Установить Telegram webhook |
| `npm run lint` | Проверить код |
| `npm run format` | Форматировать код |
