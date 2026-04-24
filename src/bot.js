import { Bot } from 'grammy';
import { createWriteStream } from 'fs';
import { mkdir } from 'fs/promises';
import { join } from 'path';
import { pipeline } from 'stream/promises';
import { config } from './config.js';
import { logger } from './utils/logger.js';
import {
  findOrCreateUser,
  createDocument,
  getLatestReadyDocumentForUser,
  getLatestDocumentForUser,
  listUserDocuments,
} from './documents/service.js';
import { enqueueDocumentProcessing } from './queue/index.js';
import { answerQuestion } from './rag/answer.js';

if (!config.TELEGRAM_BOT_TOKEN) {
  throw new Error('TELEGRAM_BOT_TOKEN is not configured');
}

export const bot = new Bot(config.TELEGRAM_BOT_TOKEN);

let initialized = false;
export async function initBot() {
  if (initialized) return;
  await bot.init();
  initialized = true;
}

const SUPPORTED_MIME = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function shortId(id) {
  return id.slice(0, 8);
}

async function downloadTelegramFile(fileId, destPath) {
  const file = await bot.api.getFile(fileId);
  const url = `https://api.telegram.org/file/bot${config.TELEGRAM_BOT_TOKEN}/${file.file_path}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to download file: ${response.status}`);
  await pipeline(response.body, createWriteStream(destPath));
}

bot.command('start', async (ctx) => {
  await ctx.reply(
    'Привет! Я DocuChat 📄\n\nПришли PDF или DOCX — я обработаю документ, и ты сможешь задавать вопросы по нему.'
  );
});

bot.command('help', async (ctx) => {
  await ctx.reply(
    'Как пользоваться:\n\n' +
      '1. Пришли PDF или DOCX\n' +
      '2. Дождись обработки\n' +
      '3. Задай вопрос обычным сообщением\n\n' +
      '/status — статус последнего документа\n' +
      '/documents — список последних документов'
  );
});

bot.command('status', async (ctx) => {
  try {
    const user = await findOrCreateUser({
      telegramId: String(ctx.from.id),
      username: ctx.from.username,
      firstName: ctx.from.first_name,
      lastName: ctx.from.last_name,
    });
    const doc = await getLatestDocumentForUser(user.id);
    if (!doc) {
      await ctx.reply('Документов пока нет. Пришли PDF или DOCX.');
      return;
    }
    const statusEmoji = { pending: '⏳', processing: '⚙️', ready: '✅', failed: '❌' };
    await ctx.reply(
      `Последний документ:\n` +
        `📄 ${doc.originalName}\n` +
        `${statusEmoji[doc.status] ?? '?'} Статус: ${doc.status}\n` +
        `ID: ${shortId(doc.id)}\n` +
        (doc.error ? `Ошибка: ${doc.error}` : '')
    );
  } catch (err) {
    logger.error(err, 'Error in /status');
    await ctx.reply('Ошибка при получении статуса.');
  }
});

bot.command('documents', async (ctx) => {
  try {
    const user = await findOrCreateUser({
      telegramId: String(ctx.from.id),
      username: ctx.from.username,
      firstName: ctx.from.first_name,
      lastName: ctx.from.last_name,
    });
    const docs = await listUserDocuments(user.id, 5);
    if (!docs.length) {
      await ctx.reply('Документов пока нет.');
      return;
    }
    const statusEmoji = { pending: '⏳', processing: '⚙️', ready: '✅', failed: '❌' };
    const lines = docs.map(
      (d) =>
        `${statusEmoji[d.status] ?? '?'} ${d.originalName}\n` +
        `   ID: ${shortId(d.id)} | Чанков: ${d.chunksCount} | ${d.createdAt.toLocaleDateString('ru-RU')}`
    );
    await ctx.reply('Ваши документы:\n\n' + lines.join('\n\n'));
  } catch (err) {
    logger.error(err, 'Error in /documents');
    await ctx.reply('Ошибка при получении списка документов.');
  }
});

bot.on('message:document', async (ctx) => {
  const doc = ctx.message.document;

  if (!SUPPORTED_MIME.has(doc.mime_type)) {
    await ctx.reply('Поддерживаются только PDF и DOCX файлы.');
    return;
  }

  try {
    const user = await findOrCreateUser({
      telegramId: String(ctx.from.id),
      username: ctx.from.username,
      firstName: ctx.from.first_name,
      lastName: ctx.from.last_name,
    });

    // Create DB record first to get the UUID for the path
    const record = await createDocument({
      userId: user.id,
      originalName: doc.file_name ?? 'document',
      filePath: 'pending',
      mimeType: doc.mime_type,
      fileSize: doc.file_size,
    });

    const userDir = join(config.UPLOAD_DIR, user.id);
    await mkdir(userDir, { recursive: true });
    const filePath = join(userDir, `${record.id}-${doc.file_name ?? 'document'}`);

    // Update path now that we know it
    const { db } = await import('./db/client.js');
    const { documents } = await import('./db/schema.js');
    const { eq } = await import('drizzle-orm');
    await db.update(documents).set({ filePath }).where(eq(documents.id, record.id));

    await ctx.reply('Скачиваю файл...');
    await downloadTelegramFile(doc.file_id, filePath);

    await enqueueDocumentProcessing(record.id);

    await ctx.reply(
      `Документ принят и поставлен в обработку.\nID: ${shortId(record.id)}\n\nПолучишь уведомление... пока просто подожди и используй /status.`
    );
    logger.info({ documentId: record.id, userId: user.id }, 'Document queued for processing');
  } catch (err) {
    logger.error(err, 'Error handling document upload');
    await ctx.reply('Ошибка при обработке файла. Попробуй ещё раз.');
  }
});

bot.on('message:text', async (ctx) => {
  if (ctx.message.text.startsWith('/')) return;

  try {
    const user = await findOrCreateUser({
      telegramId: String(ctx.from.id),
      username: ctx.from.username,
      firstName: ctx.from.first_name,
      lastName: ctx.from.last_name,
    });

    const doc = await getLatestReadyDocumentForUser(user.id);
    if (!doc) {
      await ctx.reply(
        'Нет готового документа для поиска. Загрузи PDF или DOCX и дождись обработки (/status).'
      );
      return;
    }

    await ctx.replyWithChatAction('typing');

    const { answer, sources } = await answerQuestion({
      userId: user.id,
      documentId: doc.id,
      question: ctx.message.text,
    });

    let replyText = answer;
    if (sources.length > 0) {
      replyText +=
        '\n\nИсточники:\n' +
        sources.map((s, i) => `${i + 1}. Фрагмент ${s.chunkIndex + 1}: ${s.preview}`).join('\n');
    }

    await ctx.reply(replyText);
  } catch (err) {
    logger.error(err, 'Error handling text question');
    await ctx.reply('Произошла ошибка при обработке вопроса. Попробуй позже.');
  }
});
