import { config } from '../config.js';
import { SYSTEM_PROMPT, buildUserPrompt } from './prompts.js';

const BASE_URL = 'https://llm.api.cloud.yandex.net/foundationModels/v1';

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    Authorization: `Api-Key ${config.YANDEX_API_KEY}`,
    'x-folder-id': config.YANDEX_FOLDER_ID,
  };
}

export async function generateEmbedding(text) {
  const modelUri = `emb://${config.YANDEX_FOLDER_ID}/${config.YANDEX_EMBEDDING_MODEL}/latest`;

  const response = await fetch(`${BASE_URL}/textEmbedding`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ modelUri, text }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Yandex embedding error ${response.status}: ${body}`);
  }

  const data = await response.json();
  const embedding = data.embedding;

  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error('Yandex returned empty embedding');
  }

  // Yandex text-search-doc/text-search-query → 256 dimensions
  if (embedding.length !== 256) {
    throw new Error(
      `Unexpected embedding dimension: got ${embedding.length}, expected 256. ` +
        'Update schema and migrations to match the actual dimension.'
    );
  }

  return embedding;
}

export async function generateAnswer({ question, chunks }) {
  if (!chunks.length) {
    return 'В документе нет информации по этому вопросу.';
  }

  const modelUri = `gpt://${config.YANDEX_FOLDER_ID}/${config.YANDEX_CHAT_MODEL}/latest`;
  const userPrompt = buildUserPrompt(question, chunks);

  const response = await fetch(`${BASE_URL}/completion`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({
      modelUri,
      completionOptions: {
        stream: false,
        temperature: 0.3,
        maxTokens: 2000,
      },
      messages: [
        { role: 'system', text: SYSTEM_PROMPT },
        { role: 'user', text: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Yandex completion error ${response.status}: ${body}`);
  }

  const data = await response.json();
  const alternative = data.result?.alternatives?.[0];

  if (!alternative?.message?.text) {
    throw new Error('Yandex returned no answer text');
  }

  return alternative.message.text;
}
