import { convertMarkdown, type ParseMode } from './markdownConverter';

/**
 * Markdown Splitter Utility
 * Splits large markdown documents into chunks to avoid Telegram API length limits
 */

export interface SplitMarkdownResult {
  chunks: string[];
  isSplit: boolean;
  originalLength: number;
  actualConvertedLength: number;
  chunkCount: number;
}

function measureConvertedSize(markdown: string, parseMode: ParseMode = 'HTML'): number {
  try {
    const converted = convertMarkdown(markdown, parseMode);
    return converted.length;
  } catch {
    return markdown.length * 3;
  }
}

function findSplitPoint(text: string, startPos: number, endPos: number): number | null {
  const middle = Math.floor((startPos + endPos) / 2);
  const searchRange = Math.floor((endPos - startPos) * 0.3);

  const searchStart = Math.max(startPos, middle - searchRange);
  const searchEnd = Math.min(endPos, middle + searchRange);

  // Try to find --- (horizontal rule)
  for (let i = searchStart; i <= searchEnd; i++) {
    if (
      text.substring(i, i + 3) === '---' &&
      (i === 0 || text[i - 1] === '\n') &&
      (i + 3 >= text.length || text[i + 3] === '\n')
    ) {
      return i;
    }
  }

  // Try to find # (header)
  for (let i = searchStart; i <= searchEnd; i++) {
    if (text[i] === '#' && (i === 0 || text[i - 1] === '\n')) {
      return i;
    }
  }

  // Try to find newline
  for (let i = searchStart; i <= searchEnd; i++) {
    if (text[i] === '\n') {
      return i + 1;
    }
  }

  return null;
}

export function splitMarkdown(
  markdown: string,
  parseMode: ParseMode = 'HTML',
): SplitMarkdownResult {
  const originalLength = markdown.length;
  const actualConvertedLength = measureConvertedSize(markdown, parseMode);

  const SPLIT_THRESHOLD = 4050;

  if (actualConvertedLength < SPLIT_THRESHOLD) {
    return {
      chunks: [markdown],
      isSplit: false,
      originalLength,
      actualConvertedLength,
      chunkCount: 1,
    };
  }

  const chunks: string[] = [];
  let currentPos = 0;

  while (currentPos < markdown.length) {
    let chunkEndPos = currentPos + 1000;
    let bestSplitPoint: number | null = null;

    while (chunkEndPos < markdown.length && chunkEndPos <= currentPos + 5000) {
      const testChunk = markdown.substring(currentPos, chunkEndPos);
      const testLength = measureConvertedSize(testChunk, parseMode);

      if (testLength > SPLIT_THRESHOLD) {
        bestSplitPoint = findSplitPoint(markdown, currentPos, chunkEndPos);
        break;
      }

      chunkEndPos += 200;
    }

    if (chunkEndPos >= markdown.length) {
      const chunk = markdown.substring(currentPos).trim();
      if (chunk.length > 0) {
        chunks.push(chunk);
      }
      break;
    }

    if (bestSplitPoint && bestSplitPoint > currentPos) {
      const chunk = markdown.substring(currentPos, bestSplitPoint).trim();
      if (chunk.length > 0) {
        chunks.push(chunk);
      }
      currentPos = bestSplitPoint;
    } else {
      let splitPos = chunkEndPos;
      const newlinePos = markdown.lastIndexOf('\n', chunkEndPos);
      if (newlinePos > currentPos) {
        splitPos = newlinePos;
      }
      const chunk = markdown.substring(currentPos, splitPos).trim();
      if (chunk.length > 0) {
        chunks.push(chunk);
      }
      currentPos = splitPos + 1;
    }
  }

  if (chunks.length === 0) {
    chunks.push(markdown);
  }

  return {
    chunks,
    isSplit: chunks.length > 1,
    originalLength,
    actualConvertedLength,
    chunkCount: chunks.length,
  };
}

export function addPageNumbers(chunks: string[]): string[] {
  return chunks.map((chunk, index) => {
    const pageNumber = `${index + 1}/${chunks.length}`;
    const pageFooter = `\n\n---\n**[${pageNumber}]**`;
    return chunk + pageFooter;
  });
}

export function prepareMarkdownChunks(markdown: string, parseMode: ParseMode = 'HTML'): string[] {
  const splitResult = splitMarkdown(markdown, parseMode);

  if (!splitResult.isSplit) {
    return splitResult.chunks;
  }

  return addPageNumbers(splitResult.chunks);
}

export function getSequentialSendDelay(): number {
  return 1000;
}
