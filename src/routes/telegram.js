import { bot } from '../bot.js';
import { config } from '../config.js';

export async function telegramRoutes(fastify) {
  fastify.post(config.TELEGRAM_WEBHOOK_PATH, async (req, reply) => {
    if (config.TELEGRAM_WEBHOOK_SECRET) {
      const secret = req.headers['x-telegram-bot-api-secret-token'];
      if (secret !== config.TELEGRAM_WEBHOOK_SECRET) {
        return reply.code(401).send({ error: 'Unauthorized' });
      }
    }

    try {
      await bot.handleUpdate(req.body);
    } catch (err) {
      req.log.error(err, 'Error handling Telegram update');
    }

    return reply.code(200).send({ ok: true });
  });
}
