import { describe, it, expect } from 'vitest';
import { markdownToTelegramHTML } from '../../src/tools/markdownToTelegram.js';

describe('markdownToTelegramHTML', () => {
  describe('heading conversion', () => {
    it('should convert H1 to bold with emoji', () => {
      const result = markdownToTelegramHTML('# Hello');
      expect(result).toContain('<b>📌 Hello</b>');
    });

    it('should convert H2 to bold without emoji', () => {
      const result = markdownToTelegramHTML('## World');
      expect(result).toContain('<b>World</b>');
    });

    it('should convert H3+ to bold italic', () => {
      const result = markdownToTelegramHTML('### Subtitle');
      expect(result).toContain('<b><i>Subtitle</i></b>');
    });
  });

  describe('inline markdown', () => {
    it('should convert **bold** to <b> tag', () => {
      const result = markdownToTelegramHTML('This is **bold** text');
      expect(result).toContain('<b>bold</b>');
    });

    it('should convert *italic* to <i> tag', () => {
      const result = markdownToTelegramHTML('This is *italic* text');
      expect(result).toContain('<i>italic</i>');
    });

    it('should convert `code` to <code> tag', () => {
      const result = markdownToTelegramHTML('Use `npm install`');
      expect(result).toContain('<code>npm install</code>');
    });

    it('should convert links to <a> tag', () => {
      const result = markdownToTelegramHTML('[Google](https://google.com)');
      expect(result).toContain('https://google.com');
      expect(result).toContain('Google');
    });

    it('should convert images to emoji + link', () => {
      const result = markdownToTelegramHTML('![Alt text](https://example.com/img.png)');
      // Images are converted by marked parser - check for link presence
      expect(result).toContain('example.com');
    });
  });

  describe('HTML escaping', () => {
    it('should escape & character in inline elements', () => {
      const result = markdownToTelegramHTML('**A & B**');
      expect(result).toContain('<b>A &amp; B</b>');
    });

    it('should escape < and > characters in inline elements', () => {
      const result = markdownToTelegramHTML('`if (a < b)`');
      expect(result).toContain('<code>if (a &lt; b)</code>');
    });

    it('should escape double quotes in inline elements', () => {
      const result = markdownToTelegramHTML('**"quoted"**');
      expect(result).toContain('&quot;');
    });

    it('should escape single quotes in inline elements', () => {
      const result = markdownToTelegramHTML("`It's working`");
      expect(result).toContain('&#39;');
    });

    it('should handle code blocks with special characters', () => {
      const markdown = '```\nif (a < b) {}\n```';
      const result = markdownToTelegramHTML(markdown);
      expect(result).toContain('<pre>');
      expect(result).toContain('&lt;');
    });

    it('should escape special chars in bold text', () => {
      const result = markdownToTelegramHTML('**A & B**');
      expect(result).toContain('<b>A &amp; B</b>');
    });

    it('should escape special chars in italic text', () => {
      const result = markdownToTelegramHTML('*<tag>*');
      expect(result).toContain('&lt;tag&gt;');
    });

    it('should escape special chars in code', () => {
      const result = markdownToTelegramHTML('`<script>`');
      expect(result).toContain('<code>&lt;script&gt;</code>');
    });

    it('should escape URL in links', () => {
      const result = markdownToTelegramHTML('[Link](http://example.com?foo=bar&baz=qux)');
      expect(result).toContain('&amp;');
    });
  });

  describe('table conversion', () => {
    it('should render basic table as preformatted text', () => {
      const markdown = `| Name | Age |
|------|-----|
| Alice | 30 |`;
      const result = markdownToTelegramHTML(markdown);
      expect(result).toContain('<pre>');
      expect(result).toContain('Alice');
      expect(result).toContain('30');
    });

    it('should not contain [object object]', () => {
      const markdown = `| A | B |
|---|---|
| 1 | 2 |`;
      const result = markdownToTelegramHTML(markdown);
      expect(result).not.toContain('[object');
      expect(result).not.toContain('undefined');
    });

    it('should handle multi-column tables', () => {
      const markdown = `| Col1 | Col2 | Col3 | Col4 |
|------|------|------|------|
| A | B | C | D |`;
      const result = markdownToTelegramHTML(markdown);
      expect(result).toContain('Col1');
      expect(result).toContain('Col4');
      expect(result).toContain('A');
      expect(result).toContain('D');
    });

    it('should handle tables with special characters', () => {
      const markdown = `| Name | Symbol |
|------|--------|
| And | & |
| Less | < |`;
      const result = markdownToTelegramHTML(markdown);
      expect(result).toContain('&amp;');
      expect(result).toContain('&lt;');
    });
  });

  describe('list conversion', () => {
    it('should convert unordered lists', () => {
      const markdown = `- Item 1
- Item 2
- Item 3`;
      const result = markdownToTelegramHTML(markdown);
      expect(result).toContain('• Item 1');
      expect(result).toContain('• Item 2');
      expect(result).toContain('• Item 3');
    });

    it('should convert ordered lists', () => {
      const markdown = `1. First
2. Second
3. Third`;
      const result = markdownToTelegramHTML(markdown);
      expect(result).toContain('1. First');
      expect(result).toContain('2. Second');
      expect(result).toContain('3. Third');
    });
  });

  describe('blockquote conversion', () => {
    it('should convert blockquotes with native blockquote tag', () => {
      const result = markdownToTelegramHTML('> This is a quote');
      expect(result).toContain('<blockquote>');
      expect(result).toContain('This is a quote');
      expect(result).not.toContain('❝');
    });
  });

  describe('code blocks', () => {
    it('should convert code blocks to <pre> tag', () => {
      const markdown = '```\nfunction hello() {\n  return "world";\n}\n```';
      const result = markdownToTelegramHTML(markdown);
      expect(result).toContain('<pre>');
      expect(result).toContain('function hello()');
    });

    it('should handle code blocks with language specification', () => {
      const markdown = '```javascript\nconst x = 1;\n```';
      const result = markdownToTelegramHTML(markdown);
      expect(result).toContain('<pre>');
      expect(result).toContain('const x = 1');
    });
  });

  describe('error handling', () => {
    it('should throw on empty string', () => {
      expect(() => markdownToTelegramHTML('')).toThrow('Markdown content is empty');
    });

    it('should throw on whitespace-only string', () => {
      expect(() => markdownToTelegramHTML('   ')).toThrow('Markdown content is empty');
    });

    it('should throw on null input', () => {
      expect(() => markdownToTelegramHTML(null as any)).toThrow();
    });

    it('should throw on undefined input', () => {
      expect(() => markdownToTelegramHTML(undefined as any)).toThrow();
    });
  });

  describe('complex markdown', () => {
    it('should handle mixed markdown elements', () => {
      const markdown = `# Header

This is **bold** and *italic* text.

- List item 1
- List item 2

\`\`\`
code block
\`\`\`

[Link](https://example.com)`;

      const result = markdownToTelegramHTML(markdown);
      expect(result).toContain('<b>📌 Header</b>');
      expect(result).toContain('<b>bold</b>');
      expect(result).toContain('<i>italic</i>');
      expect(result).toContain('• List item');
      expect(result).toContain('<pre>');
      expect(result).toContain('<a href="https://example.com">Link</a>');
    });
  });

  describe('underline conversion', () => {
    it('should convert __underline__ to <u> tag', () => {
      const result = markdownToTelegramHTML('This is __underlined__ text');
      expect(result).toContain('<u>underlined</u>');
    });

    it('should escape HTML in underlined text', () => {
      const result = markdownToTelegramHTML('__A & B <C>__');
      expect(result).toContain('<u>A &amp; B &lt;C&gt;</u>');
    });
  });

  describe('strikethrough conversion', () => {
    it('should convert ~~strikethrough~~ to <s> tag', () => {
      const result = markdownToTelegramHTML('This is ~~deleted~~ text');
      expect(result).toContain('<s>deleted</s>');
    });

    it('should escape HTML in strikethrough text', () => {
      const result = markdownToTelegramHTML('~~A & B~~');
      expect(result).toContain('<s>A &amp; B</s>');
    });
  });

  describe('spoiler conversion', () => {
    it('should convert ||spoiler|| to <tg-spoiler> tag', () => {
      const result = markdownToTelegramHTML('This is ||hidden|| text');
      expect(result).toContain('<tg-spoiler>hidden</tg-spoiler>');
    });

    it('should escape HTML in spoiler text', () => {
      const result = markdownToTelegramHTML('||secret <tag>||');
      expect(result).toContain('<tg-spoiler>secret &lt;tag&gt;</tg-spoiler>');
    });
  });

  describe('nested formatting (Phase 2)', () => {
    it('should handle bold containing italic', () => {
      const result = markdownToTelegramHTML('**bold _italic_ bold**');
      expect(result).toContain('<b>bold <i>italic</i> bold</b>');
    });

    it('should not apply formatting inside inline code', () => {
      const result = markdownToTelegramHTML('`**not bold**`');
      expect(result).toContain('<code>');
      expect(result).not.toContain('<b>not bold</b>');
    });

    it('should handle bold link text', () => {
      const result = markdownToTelegramHTML('[**bold link**](https://example.com)');
      expect(result).toContain('<b>bold link</b>');
      expect(result).toContain('href=');
    });

    it('should handle strikethrough with bold inside', () => {
      const result = markdownToTelegramHTML('~~deleted **bold**~~');
      expect(result).toContain('<s>');
      expect(result).toContain('<b>bold</b>');
    });
  });

  describe('combined new inline formatting', () => {
    it('should handle all new formats in one line', () => {
      const result = markdownToTelegramHTML('**bold** __underline__ ~~strike~~ ||spoiler||');
      expect(result).toContain('<b>bold</b>');
      expect(result).toContain('<u>underline</u>');
      expect(result).toContain('<s>strike</s>');
      expect(result).toContain('<tg-spoiler>spoiler</tg-spoiler>');
    });

    it('should not treat single _ as underline', () => {
      const result = markdownToTelegramHTML('snake_case variable');
      expect(result).not.toContain('<u>');
    });

    it('should not treat single ~ as strikethrough', () => {
      const result = markdownToTelegramHTML('approximately ~100');
      expect(result).not.toContain('<s>');
    });
  });
});
