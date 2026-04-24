# DocuChat

AI-ассистент по документам через Telegram. Загружаешь PDF или DOCX — задаёшь вопросы по документу.

## Стек

- Node.js 20, Fastify, JavaScript ES Modules
- PostgreSQL 16 + pgvector (косинусный поиск, vector(256))
- Drizzle ORM
- Redis + BullMQ (очередь обработки)
- grammy (Telegram Bot API)
- Yandex Cloud Foundation Models (YandexGPT + embeddings)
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
TELEGRAM_BOT_TOKEN=   # получи у @BotFather
YANDEX_API_KEY=       # API-ключ сервисного аккаунта Yandex Cloud
YANDEX_FOLDER_ID=     # ID каталога Yandex Cloud (console.yandex.cloud → каталог → Overview)
PUBLIC_WEBHOOK_URL=   # публичный URL сервера (ngrok и т.п.)
```

Необязательные (есть дефолты):

```
YANDEX_CHAT_MODEL=yandexgpt-lite          # или yandexgpt
YANDEX_EMBEDDING_MODEL=text-search-doc    # embedding модель (256 измерений)
TELEGRAM_WEBHOOK_SECRET=any-random-string # рекомендую для защиты webhook
```

#### Как получить YANDEX_API_KEY и YANDEX_FOLDER_ID

1. Зайди в [console.yandex.cloud](https://console.yandex.cloud)
2. Создай сервисный аккаунт: IAM → Сервисные аккаунты → Создать
3. Назначь роль: `ai.languageModels.user`
4. Создай API-ключ для этого аккаунта: Сервисные аккаунты → аккаунт → API-ключи → Создать
5. `YANDEX_FOLDER_ID` — ID каталога на странице Overview выбранного каталога

### 3. Подними Postgres + Redis

```bash
docker compose up -d
```

### 4. Примени миграции

```bash
npm run db:migrate
```

Создаёт таблицы `users`, `documents`, `chunks` с `vector(256)` и включает pgvector.

> **После смены провайдера с Gemini на Yandex:** если ранее уже запускал миграции с `vector(768)`,
> нужно пересоздать БД:
> ```bash
> docker compose down -v
> docker compose up -d
> npm run db:migrate
> ```

### 5. Запусти сервер

```bash
npm run dev        # с авто-перезагрузкой
# или
npm start
```

### 6. Запусти worker (отдельный терминал)

```bash
npm run worker
```

### 7. Установи Telegram webhook

Для локальной разработки используй [ngrok](https://ngrok.com):

```bash
ngrok http 3000
# скопируй https://xxxx.ngrok.io → вставь в PUBLIC_WEBHOOK_URL в .env
npm run telegram:set-webhook
```

## Проверка

```bash
curl http://localhost:3000/health
# → {"status":"ok","service":"docuchat","timestamp":"..."}
```

## MVP flow

1. Пользователь отправляет PDF/DOCX в Telegram
2. Бот скачивает файл → создаёт запись в `documents` → ставит задачу в BullMQ
3. Worker: парсит документ → нарезает на чанки → Yandex embeddings → сохраняет в `chunks` (pgvector, 256 измерений)
4. Статус документа → `ready`
5. Пользователь задаёт вопрос текстом
6. Бот: embedding вопроса → cosine search в pgvector → контекст + вопрос → YandexGPT → ответ с источниками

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
