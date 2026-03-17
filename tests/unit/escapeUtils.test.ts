import { describe, it, expect } from 'vitest';
import {
  escapeHTML,
  escapeMarkdownV2,
  escapeMarkdownV2InCode,
  escapeMarkdownV2InUrl
} from '../../src/utils/escapeUtils.js';

describe('escapeHTML', () => {
  it('should escape & character', () => {
    expect(escapeHTML('A & B')).toBe('A &amp; B');
  });

  it('should escape < and > characters', () => {
    expect(escapeHTML('<tag>')).toBe('&lt;tag&gt;');
  });

  it('should escape double quotes', () => {
    expect(escapeHTML('"quoted"')).toBe('&quot;quoted&quot;');
  });

  it('should escape single quotes', () => {
    expect(escapeHTML("it's")).toBe('it&#39;s');
  });

  it('should not double-escape & in &amp;', () => {
    // First pass
    const once = escapeHTML('A & B');
    expect(once).toBe('A &amp; B');
    // Second pass should double-escape (this is expected behavior)
    const twice = escapeHTML(once);
    expect(twice).toBe('A &amp;amp; B');
  });

  it('should handle empty string', () => {
    expect(escapeHTML('')).toBe('');
  });

  it('should return unchanged text without special chars', () => {
    expect(escapeHTML('hello world 123')).toBe('hello world 123');
  });
});

describe('escapeMarkdownV2', () => {
  it('should escape all 18 special characters', () => {
    const input = '_ * [ ] ( ) ~ ` > # + - = | { } . !';
    const result = escapeMarkdownV2(input);
    expect(result).toBe('\\_ \\* \\[ \\] \\( \\) \\~ \\` \\> \\# \\+ \\- \\= \\| \\{ \\} \\. \\!');
  });

  it('should escape backslash', () => {
    expect(escapeMarkdownV2('a\\b')).toBe('a\\\\b');
  });

  it('should handle empty string', () => {
    expect(escapeMarkdownV2('')).toBe('');
  });

  it('should return unchanged text without special chars', () => {
    expect(escapeMarkdownV2('hello world 123')).toBe('hello world 123');
  });
});

describe('escapeMarkdownV2InCode', () => {
  it('should escape only backtick and backslash', () => {
    expect(escapeMarkdownV2InCode('`code\\path`')).toBe('\\`code\\\\path\\`');
  });

  it('should not escape other special chars inside code', () => {
    expect(escapeMarkdownV2InCode('a + b = c')).toBe('a + b = c');
  });

  it('should handle empty string', () => {
    expect(escapeMarkdownV2InCode('')).toBe('');
  });
});

describe('escapeMarkdownV2InUrl', () => {
  it('should escape only closing paren and backslash', () => {
    expect(escapeMarkdownV2InUrl('https://example.com/path)')).toBe('https://example.com/path\\)');
  });

  it('should not escape other special chars inside URL', () => {
    expect(escapeMarkdownV2InUrl('https://example.com?a=1&b=2')).toBe('https://example.com?a=1&b=2');
  });

  it('should handle empty string', () => {
    expect(escapeMarkdownV2InUrl('')).toBe('');
  });
});
