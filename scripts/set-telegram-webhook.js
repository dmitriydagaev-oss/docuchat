import '../src/config.js';
import { config } from '../src/config.js';

if (!config.TELEGRAM_BOT_TOKEN) {
  console.error('Error: TELEGRAM_BOT_TOKEN is not set in .env');
  process.exit(1);
}

if (!config.PUBLIC_WEBHOOK_URL) {
  console.error('Error: PUBLIC_WEBHOOK_URL is not set in .env');
  process.exit(1);
}

const webhookUrl = `${config.PUBLIC_WEBHOOK_URL}${config.TELEGRAM_WEBHOOK_PATH}`;

const body = { url: webhookUrl };
if (config.TELEGRAM_WEBHOOK_SECRET) {
  body.secret_token = config.TELEGRAM_WEBHOOK_SECRET;
}

console.error(`Setting webhook to: ${webhookUrl}`);

const response = await fetch(
  `https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}/setWebhook`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
);

const data = await response.json();

if (data.ok) {
  console.error(`Webhook set successfully: ${webhookUrl}`);
} else {
  console.error(`Failed to set webhook: ${data.description}`);
  process.exit(1);
}
