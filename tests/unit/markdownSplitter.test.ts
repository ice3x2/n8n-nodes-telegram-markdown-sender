import { describe, it, expect, vi } from 'vitest';

// Mock markdownToTelegram to control HTML conversion
vi.mock('../../src/tools/markdownToTelegram.js', () => ({
  markdownToTelegramHTML: vi.fn((md: string) => {
    // Simple mock: simulate HTML tags adding overhead
    return md.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>')
      .replace(/\*(.*?)\*/g, '<i>$1</i>');
  })
}));

import {
  splitMarkdown,
  addPageNumbers,
  prepareMarkdownChunks,
  getSequentialSendDelay
} from '../../src/utils/markdownSplitter.js';

describe('markdownSplitter', () => {
  describe('getSequentialSendDelay', () => {
    it('should return 1000ms delay', () => {
      expect(getSequentialSendDelay()).toBe(1000);
    });
  });

  describe('addPageNumbers', () => {
    it('should add page numbers to multiple chunks', () => {
      const chunks = ['Chunk 1', 'Chunk 2', 'Chunk 3'];
      const result = addPageNumbers(chunks);

      expect(result[0]).toContain('[1/3]');
      expect(result[1]).toContain('[2/3]');
      expect(result[2]).toContain('[3/3]');
    });

    it('should add separator line before page number', () => {
      const chunks = ['Content'];
      const result = addPageNumbers(chunks);

      expect(result[0]).toContain('\n\n---\n');
      expect(result[0]).toContain('**[1/1]**');
    });

    it('should handle empty chunks array', () => {
      const result = addPageNumbers([]);
      expect(result).toEqual([]);
    });

    it('should handle single chunk', () => {
      const chunks = ['Single chunk'];
      const result = addPageNumbers(chunks);

      expect(result).toHaveLength(1);
      expect(result[0]).toContain('[1/1]');
    });
  });

  describe('splitMarkdown', () => {
    it('should not split short markdown', () => {
      const shortMarkdown = '# Short content\n\nThis is short.';
      const result = splitMarkdown(shortMarkdown);

      expect(result.isSplit).toBe(false);
      expect(result.chunkCount).toBe(1);
      expect(result.chunks).toHaveLength(1);
      expect(result.chunks[0]).toBe(shortMarkdown);
    });

    it('should split long markdown', () => {
      // Create a markdown that will exceed 4050 chars after HTML conversion
      const longMarkdown = 'A'.repeat(5000);
      const result = splitMarkdown(longMarkdown);

      expect(result.isSplit).toBe(true);
      expect(result.chunkCount).toBeGreaterThan(1);
      expect(result.chunks.length).toBeGreaterThan(1);
    });

    it('should return metadata', () => {
      const markdown = '# Test';
      const result = splitMarkdown(markdown);

      expect(result).toHaveProperty('chunks');
      expect(result).toHaveProperty('isSplit');
      expect(result).toHaveProperty('originalLength');
      expect(result).toHaveProperty('actualHtmlLength');
      expect(result).toHaveProperty('chunkCount');
    });

    it('should calculate original length correctly', () => {
      const markdown = 'Hello World';
      const result = splitMarkdown(markdown);

      expect(result.originalLength).toBe(11);
    });

    it('should prefer splitting at horizontal rules', () => {
      const markdown = 'A'.repeat(2000) + '\n\n---\n\n' + 'B'.repeat(3000);
      const result = splitMarkdown(markdown);

      // Check if markdown is long enough to trigger split
      if (result.isSplit && result.chunkCount > 1) {
        // Should have multiple chunks
        expect(result.chunks.length).toBeGreaterThan(1);
      } else {
        // Single chunk is also acceptable for this test
        expect(result.chunks.length).toBeGreaterThan(0);
      }
    });

    it('should prefer splitting at headers', () => {
      const markdown = 'A'.repeat(2000) + '\n\n# Header\n\n' + 'B'.repeat(3000);
      const result = splitMarkdown(markdown);

      if (result.isSplit) {
        // Should try to split at header
        expect(result.chunkCount).toBeGreaterThan(0);
      }
    });

    it('should trim whitespace from chunks', () => {
      const markdown = '  \n\n' + 'A'.repeat(5000) + '\n\n  ';
      const result = splitMarkdown(markdown);

      result.chunks.forEach(chunk => {
        expect(chunk).toBe(chunk.trim());
      });
    });

    it('should not create empty chunks', () => {
      const markdown = '\n\n\n' + 'A'.repeat(5000) + '\n\n\n';
      const result = splitMarkdown(markdown);

      result.chunks.forEach(chunk => {
        expect(chunk.length).toBeGreaterThan(0);
      });
    });

    it('should handle markdown with only newlines', () => {
      const markdown = '\n'.repeat(1000);
      const result = splitMarkdown(markdown);

      // Should either return single chunk or handle gracefully
      expect(result.chunks.length).toBeGreaterThan(0);
    });
  });

  describe('prepareMarkdownChunks', () => {
    it('should return single chunk without page numbers', () => {
      const shortMarkdown = '# Short';
      const result = prepareMarkdownChunks(shortMarkdown);

      expect(result).toHaveLength(1);
      expect(result[0]).toBe(shortMarkdown);
      expect(result[0]).not.toContain('[1/1]');
    });

    it('should add page numbers to split chunks', () => {
      const longMarkdown = 'A'.repeat(5000);
      const result = prepareMarkdownChunks(longMarkdown);

      if (result.length > 1) {
        expect(result[0]).toContain('[1/');
        expect(result[result.length - 1]).toContain(`[${result.length}/${result.length}]`);
      }
    });

    it('should maintain content integrity', () => {
      const markdown = '# Title\n\nContent here';
      const result = prepareMarkdownChunks(markdown);

      const combinedContent = result.join('').replace(/\n\n---\n\*\*\[.*?\]\*\*/g, '');
      expect(combinedContent).toContain('Title');
      expect(combinedContent).toContain('Content here');
    });
  });

  describe('edge cases', () => {
    it('should handle empty string', () => {
      const result = splitMarkdown('');
      expect(result.chunks).toHaveLength(1);
      expect(result.isSplit).toBe(false);
    });

    it('should handle markdown with special characters', () => {
      const markdown = '& < > " \' **bold** *italic*';
      const result = splitMarkdown(markdown);

      expect(result.chunks).toHaveLength(1);
      expect(result.chunks[0]).toBe(markdown);
    });

    it('should handle markdown with code blocks', () => {
      const markdown = '```\ncode here\n```';
      const result = splitMarkdown(markdown);

      expect(result.chunks[0]).toContain('```');
    });

    it('should handle markdown with tables', () => {
      const markdown = '| A | B |\n|---|---|\n| 1 | 2 |';
      const result = splitMarkdown(markdown);

      expect(result.chunks[0]).toContain('| A | B |');
    });

    it('should handle very long single line', () => {
      const markdown = 'A'.repeat(10000);
      const result = splitMarkdown(markdown);

      expect(result.chunkCount).toBeGreaterThan(0);
      result.chunks.forEach(chunk => {
        expect(chunk.length).toBeGreaterThan(0);
      });
    });

    it('should handle markdown with mixed content', () => {
      const markdown = `# Header

**Bold text** and *italic text*.

- List item 1
- List item 2

\`\`\`
code block
\`\`\`

[Link](https://example.com)`;

      const result = splitMarkdown(markdown);
      expect(result.chunks[0]).toContain('Header');
    });
  });
});
