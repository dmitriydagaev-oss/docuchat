import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config.js';
import { SYSTEM_PROMPT, buildUserPrompt } from './prompts.js';

const genAI = new GoogleGenerativeAI(config.GEMINI_API_KEY);

export async function generateEmbedding(text) {
  const model = genAI.getGenerativeModel({ model: config.GEMINI_EMBEDDING_MODEL });
  const result = await model.embedContent(text);
  return result.embedding.values;
}

export async function generateAnswer({ question, chunks }) {
  if (!chunks.length) {
    return 'В документе нет информации по этому вопросу.';
  }

  const model = genAI.getGenerativeModel({
    model: config.GEMINI_CHAT_MODEL,
    systemInstruction: SYSTEM_PROMPT,
  });

  const prompt = buildUserPrompt(question, chunks);
  const result = await model.generateContent(prompt);
  return result.response.text();
}
