export function chunkText(text, { chunkSize = 2000, overlap = 300 } = {}) {
  const normalized = text.replace(/\s+/g, ' ').trim();

  if (!normalized) return [];

  if (normalized.length <= chunkSize) {
    return [{ index: 0, content: normalized, start: 0, end: normalized.length }];
  }

  const chunks = [];
  let start = 0;
  let index = 0;

  while (start < normalized.length) {
    let end = Math.min(start + chunkSize, normalized.length);

    if (end < normalized.length) {
      // Walk back up to 150 chars to find a word boundary
      const boundary = normalized.lastIndexOf(' ', end);
      if (boundary > start) {
        end = boundary;
      }
    }

    const content = normalized.slice(start, end).trim();
    if (content.length > 0) {
      chunks.push({ index, content, start, end });
      index++;
    }

    const nextStart = end - overlap;
    if (nextStart <= start) break;
    start = nextStart;
  }

  return chunks;
}
