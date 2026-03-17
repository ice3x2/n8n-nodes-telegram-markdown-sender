import { describe, it, expect } from 'vitest';
import { markdownToTelegramV2 } from '../../src/tools/markdownToMarkdownV2.js';

describe('markdownToTelegramV2', () => {
  describe('basic formatting', () => {
    it('should convert **bold** to *bold*', () => {
      const result = markdownToTelegramV2('**bold text**');
      expect(result).toContain('*bold text*');
    });

    it('should convert *italic* to _italic_', () => {
      const result = markdownToTelegramV2('*italic text*');
      expect(result).toContain('_italic text_');
    });

    it('should convert ~~strikethrough~~ to ~strikethrough~', () => {
      const result = markdownToTelegramV2('~~deleted~~');
      expect(result).toContain('~deleted~');
    });

    it('should convert __underline__ to __underline__', () => {
      const result = markdownToTelegramV2('__underlined__');
      expect(result).toContain('__underlined__');
    });

    it('should convert inline code', () => {
      const result = markdownToTelegramV2('Use `npm install`');
      expect(result).toContain('`npm install`');
    });
  });

  describe('special character escaping', () => {
    it('should escape MarkdownV2 special characters in text', () => {
      const result = markdownToTelegramV2('Price: 100+200=300');
      expect(result).toContain('\\+');
      expect(result).toContain('\\=');
    });

    it('should not escape inside code blocks', () => {
      const result = markdownToTelegramV2('```\na+b=c\n```');
      expect(result).toContain('a+b=c');
      expect(result).not.toContain('a\\+b\\=c');
    });
  });

  describe('block elements', () => {
    it('should convert heading to bold', () => {
      const result = markdownToTelegramV2('# Title');
      expect(result).toMatch(/^\*.*Title.*\*$/);
    });

    it('should convert blockquote with > prefix', () => {
      const result = markdownToTelegramV2('> quote');
      expect(result).toContain('>');
    });

    it('should convert code block with triple backticks', () => {
      const result = markdownToTelegramV2('```python\nprint("hi")\n```');
      expect(result).toContain('```python');
      expect(result).toContain('```');
    });

    it('should convert lists', () => {
      const result = markdownToTelegramV2('- item 1\n- item 2');
      expect(result).toContain('\\-');
      expect(result).toContain('item 1');
    });
  });

  describe('links', () => {
    it('should preserve link syntax', () => {
      const result = markdownToTelegramV2('[Google](https://google.com)');
      expect(result).toContain('[Google](https://google.com)');
    });

    it('should escape ) in URLs', () => {
      const result = markdownToTelegramV2('[link](https://example.com/path))');
      expect(result).toContain('\\)');
    });
  });

  describe('error handling', () => {
    it('should throw on empty string', () => {
      expect(() => markdownToTelegramV2('')).toThrow('Markdown content is empty');
    });

    it('should throw on whitespace-only', () => {
      expect(() => markdownToTelegramV2('   ')).toThrow('Markdown content is empty');
    });
  });
});
