import { pgClient } from '../db/client.js';
import { generateEmbedding } from './embedder.js';
import { config } from '../config.js';

export async function saveChunksWithEmbeddings({ documentId, userId, chunks: chunkList }) {
  for (const chunk of chunkList) {
    const embedding = await generateEmbedding(chunk.content);
    const vectorStr = `[${embedding.join(',')}]`;

    await pgClient`
      INSERT INTO chunks (document_id, user_id, chunk_index, content, embedding, metadata)
      VALUES (
        ${documentId}::uuid,
        ${userId}::uuid,
        ${chunk.index},
        ${chunk.content},
        ${vectorStr}::vector,
        ${JSON.stringify({ start: chunk.start, end: chunk.end })}::jsonb
      )
    `;
  }
}

export async function findSimilarChunks({ userId, documentId, question, limit }) {
  const topK = limit ?? config.TOP_K;
  const embedding = await generateEmbedding(question);
  const vectorStr = `[${embedding.join(',')}]`;

  const rows = await pgClient`
    SELECT id, content, chunk_index, embedding <=> ${vectorStr}::vector AS distance
    FROM chunks
    WHERE document_id = ${documentId}::uuid
      AND user_id = ${userId}::uuid
    ORDER BY distance ASC
    LIMIT ${topK}
  `;

  return rows;
}
