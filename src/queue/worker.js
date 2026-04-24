import { Worker } from 'bullmq';
import { connection } from './index.js';
import { logger } from '../utils/logger.js';
import { getDocumentById, updateDocumentStatus } from '../documents/service.js';
import { parseDocument } from '../documents/parser.js';
import { chunkText } from '../rag/chunker.js';
import { saveChunksWithEmbeddings } from '../rag/search.js';
import { config } from '../config.js';

async function processDocument(job) {
  const { documentId } = job.data;
  const log = logger.child({ documentId, jobId: job.id });

  const doc = await getDocumentById(documentId);
  if (!doc) throw new Error(`Document not found: ${documentId}`);

  log.info({ originalName: doc.originalName }, 'Starting document processing');
  await updateDocumentStatus(documentId, { status: 'processing' });

  const text = await parseDocument(doc.filePath, doc.mimeType, doc.originalName);
  log.info({ textLength: text.length }, 'Document parsed');

  const chunks = chunkText(text, {
    chunkSize: config.CHUNK_SIZE,
    overlap: config.CHUNK_OVERLAP,
  });
  log.info({ chunksCount: chunks.length }, 'Text chunked');

  await saveChunksWithEmbeddings({
    documentId: doc.id,
    userId: doc.userId,
    chunks,
  });

  await updateDocumentStatus(documentId, { status: 'ready', chunksCount: chunks.length });
  log.info('Document processing complete');
}

const worker = new Worker('documents', processDocument, {
  connection,
  concurrency: 2,
});

worker.on('completed', (job) => {
  logger.info({ jobId: job.id }, 'Job completed');
});

worker.on('failed', async (job, err) => {
  logger.error({ jobId: job?.id, err: err.message }, 'Job failed');
  if (job?.data?.documentId) {
    await updateDocumentStatus(job.data.documentId, {
      status: 'failed',
      error: err.message,
    }).catch(() => {});
  }
});

logger.info('Worker started, listening for jobs...');

process.on('SIGINT', async () => {
  await worker.close();
  process.exit(0);
});
