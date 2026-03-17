import { describe, it, expect } from 'vitest';
import { convertMarkdown } from '../../src/tools/markdownConverter.js';
import { markdownToTelegramHTML } from '../../src/tools/markdownToTelegram.js';
import { markdownToTelegramV2 } from '../../src/tools/markdownToMarkdownV2.js';

describe('convertMarkdown', () => {
  it('should default to HTML mode', () => {
    const result = convertMarkdown('**bold**');
    expect(result).toContain('<b>bold</b>');
  });

  it('should produce same result as markdownToTelegramHTML in HTML mode', () => {
    const input = '**bold** *italic* `code` [link](https://example.com)';
    expect(convertMarkdown(input, 'HTML')).toBe(markdownToTelegramHTML(input));
  });

  it('should produce same result as markdownToTelegramV2 in MarkdownV2 mode', () => {
    const input = '**bold** *italic* `code`';
    expect(convertMarkdown(input, 'MarkdownV2')).toBe(markdownToTelegramV2(input));
  });

  it('should route to MarkdownV2 converter', () => {
    const result = convertMarkdown('**bold**', 'MarkdownV2');
    expect(result).toContain('*bold*');
    expect(result).not.toContain('<b>');
  });

  describe.each([
    ['HTML', '<b>', '</b>'],
    ['MarkdownV2', '*', '*'],
  ] as const)('%s mode', (parseMode, boldOpen, boldClose) => {
    it('should convert bold text', () => {
      const result = convertMarkdown('**hello**', parseMode);
      expect(result).toContain(`${boldOpen}hello${boldClose}`);
    });
  });
});
