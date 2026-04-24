import { config } from '../src/config.js';
import { generateEmbedding } from '../src/llm/yandex.js';

console.error('Testing Yandex Cloud Foundation Models...');
console.error(`Folder ID : ${config.YANDEX_FOLDER_ID}`);
console.error(`Embedding model: ${config.YANDEX_EMBEDDING_MODEL}`);
console.error(`Chat model: ${config.YANDEX_CHAT_MODEL}`);
console.error('API Key   : [hidden]');
console.error('');

try {
  const embedding = await generateEmbedding('test document for embedding');
  console.error('Yandex API reachable');
  console.error(`Embedding dimension: ${embedding.length}`);
  console.error('Result: OK');
} catch (err) {
  console.error(`Result: FAILED — ${err.message}`);
  process.exit(1);
}
