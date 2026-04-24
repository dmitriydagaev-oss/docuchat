import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { config } from '../config.js';

export const connection = new IORedis(config.REDIS_URL, {
  maxRetriesPerRequest: null,
});

export const documentQueue = new Queue('documents', { connection });

export async function enqueueDocumentProcessing(documentId) {
  await documentQueue.add(
    'process',
    { documentId },
    {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      removeOnComplete: true,
      removeOnFail: false,
    }
  );
}
