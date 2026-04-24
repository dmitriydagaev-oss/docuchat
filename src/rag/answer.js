import { findSimilarChunks } from './search.js';
import { generateAnswer } from '../llm/gemini.js';

export async function answerQuestion({ userId, documentId, question }) {
  const rows = await findSimilarChunks({ userId, documentId, question });

  if (!rows.length) {
    return {
      answer: 'Не удалось найти релевантные фрагменты в документе.',
      sources: [],
    };
  }

  const answer = await generateAnswer({ question, chunks: rows });

  const sources = rows.map((r) => ({
    chunkIndex: r.chunk_index,
    preview: r.content.slice(0, 120).replace(/\n/g, ' ') + (r.content.length > 120 ? '…' : ''),
    distance: parseFloat(r.distance),
  }));

  return { answer, sources };
}
