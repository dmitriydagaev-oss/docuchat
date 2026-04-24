import { eq, and, desc } from 'drizzle-orm';
import { db } from '../db/client.js';
import { users, documents } from '../db/schema.js';

export async function findOrCreateUser({ telegramId, username, firstName, lastName }) {
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.telegramId, telegramId))
    .limit(1);

  if (existing[0]) return existing[0];

  const [user] = await db
    .insert(users)
    .values({ telegramId, username: username ?? null, firstName: firstName ?? null, lastName: lastName ?? null })
    .returning();

  return user;
}

export async function createDocument({ userId, originalName, filePath, mimeType, fileSize }) {
  const [doc] = await db
    .insert(documents)
    .values({ userId, originalName, filePath, mimeType: mimeType ?? null, fileSize: fileSize ?? null })
    .returning();
  return doc;
}

export async function updateDocumentStatus(id, { status, error = null, chunksCount = 0 }) {
  await db
    .update(documents)
    .set({ status, error, chunksCount, updatedAt: new Date() })
    .where(eq(documents.id, id));
}

export async function getDocumentById(id) {
  const [doc] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
  return doc ?? null;
}

export async function getLatestReadyDocumentForUser(userId) {
  const [doc] = await db
    .select()
    .from(documents)
    .where(and(eq(documents.userId, userId), eq(documents.status, 'ready')))
    .orderBy(desc(documents.createdAt))
    .limit(1);
  return doc ?? null;
}

export async function getLatestDocumentForUser(userId) {
  const [doc] = await db
    .select()
    .from(documents)
    .where(eq(documents.userId, userId))
    .orderBy(desc(documents.createdAt))
    .limit(1);
  return doc ?? null;
}

export async function listUserDocuments(userId, limit = 5) {
  return db
    .select()
    .from(documents)
    .where(eq(documents.userId, userId))
    .orderBy(desc(documents.createdAt))
    .limit(limit);
}
