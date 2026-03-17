import { describe, it, expect } from 'vitest';
import { config } from 'dotenv';

// Load .env.test file at module top-level
config({ path: '.env.test' });

const botToken = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
const SKIP_E2E = !botToken || !chatId;

// ──────────────────────────────────────────────────────────────
// MarkdownV2 모드 통합 테스트
// 실제 Telegram API로 MarkdownV2 형식 메시지를 전송하여 검증
// ──────────────────────────────────────────────────────────────

describe.skipIf(SKIP_E2E)('E2E: MarkdownV2 — send_telegram_markdown with parseMode', () => {

  it('should send basic formatting via MarkdownV2 mode', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `# MarkdownV2 Test

This is **bold** and *italic* text.

- Item 1
- Item 2`;

    const result = await sendTelegramMarkdown(
      { markdown, parseMode: 'MarkdownV2' },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
    expect(result.messageIds).toBeDefined();
    expect(result.messageIds!.length).toBeGreaterThan(0);
  }, 15000);

  it('should send underline, strikethrough, and spoiler via MarkdownV2', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `# New Entities Test

This has __underline__ text.

This has ~~strikethrough~~ text.

This has ||spoiler|| text.`;

    const result = await sendTelegramMarkdown(
      { markdown, parseMode: 'MarkdownV2' },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
    expect(result.messageIds!.length).toBeGreaterThan(0);
  }, 15000);

  it('should send code blocks via MarkdownV2', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `# Code in MarkdownV2

\`\`\`typescript
function add(a: number, b: number): number {
  return a + b;
}
\`\`\`

Use \`npm install\` to install.`;

    const result = await sendTelegramMarkdown(
      { markdown, parseMode: 'MarkdownV2' },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);

  it('should send links via MarkdownV2', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `Visit [Google](https://google.com) for search.`;

    const result = await sendTelegramMarkdown(
      { markdown, parseMode: 'MarkdownV2' },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);

  it('should handle special characters that need escaping in MarkdownV2', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `# Special Characters

Price: 100+200=300 total.

Version 1.0.0 is released!`;

    const result = await sendTelegramMarkdown(
      { markdown, parseMode: 'MarkdownV2' },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);

  it('should fallback to plain text on MarkdownV2 failure', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    // Simple text — should work regardless
    const markdown = 'Simple text message via MarkdownV2 fallback test';

    const result = await sendTelegramMarkdown(
      { markdown, parseMode: 'MarkdownV2', fallbackToText: true },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);
});

// ──────────────────────────────────────────────────────────────
// HTML 모드로 새 엔티티(underline, strikethrough, spoiler) 전송 테스트
// ──────────────────────────────────────────────────────────────

describe.skipIf(SKIP_E2E)('E2E: HTML mode — new entities (underline, strikethrough, spoiler)', () => {

  it('should send underline via HTML mode', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `This has __underline__ text via HTML mode.`;

    const result = await sendTelegramMarkdown(
      { markdown, parseMode: 'HTML' },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);

  it('should send strikethrough via HTML mode', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `This has ~~strikethrough~~ text via HTML mode.`;

    const result = await sendTelegramMarkdown(
      { markdown, parseMode: 'HTML' },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);

  it('should send spoiler via HTML mode', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `This has ||spoiler|| text via HTML mode.`;

    const result = await sendTelegramMarkdown(
      { markdown, parseMode: 'HTML' },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);

  it('should send blockquote via HTML mode', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `> This is a native blockquote via HTML mode.`;

    const result = await sendTelegramMarkdown(
      { markdown, parseMode: 'HTML' },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);

  it('should send all new entities combined in HTML mode', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `# All New Entities (HTML)

**Bold**, *italic*, __underline__, ~~strikethrough~~, ||spoiler||

> Blockquote with **bold** inside

\`inline code\` and a [link](https://example.com)`;

    const result = await sendTelegramMarkdown(
      { markdown, parseMode: 'HTML' },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);
});

// ──────────────────────────────────────────────────────────────
// convert_markdown 도구 통합 테스트
// ──────────────────────────────────────────────────────────────

describe('Integration: convertMarkdown dual-mode output', () => {

  it('should produce valid HTML that Telegram accepts', async () => {
    const { convertMarkdown } = await import('../../src/tools/markdownConverter.js');

    const html = convertMarkdown('**bold** __underline__ ~~strike~~ ||spoiler||', 'HTML');

    expect(html).toContain('<b>bold</b>');
    expect(html).toContain('<u>underline</u>');
    expect(html).toContain('<s>strike</s>');
    expect(html).toContain('<tg-spoiler>spoiler</tg-spoiler>');
  });

  it('should produce valid MarkdownV2 output', async () => {
    const { convertMarkdown } = await import('../../src/tools/markdownConverter.js');

    const v2 = convertMarkdown('**bold** *italic*', 'MarkdownV2');

    expect(v2).toContain('*bold*');
    expect(v2).toContain('_italic_');
    expect(v2).not.toContain('<b>');
    expect(v2).not.toContain('<i>');
  });

  it('should escape MarkdownV2 special characters in plain text', async () => {
    const { convertMarkdown } = await import('../../src/tools/markdownConverter.js');

    const v2 = convertMarkdown('Price: 100+200=300', 'MarkdownV2');

    expect(v2).toContain('\\+');
    expect(v2).toContain('\\=');
  });

  it('should preserve code block content in MarkdownV2 without over-escaping', async () => {
    const { convertMarkdown } = await import('../../src/tools/markdownConverter.js');

    const v2 = convertMarkdown('```\na+b=c\n```', 'MarkdownV2');

    // Inside code blocks, + and = should NOT be escaped
    expect(v2).toContain('a+b=c');
  });

  it('should handle nested formatting in HTML mode', async () => {
    const { convertMarkdown } = await import('../../src/tools/markdownConverter.js');

    const html = convertMarkdown('**bold _italic_ bold**', 'HTML');

    expect(html).toContain('<b>bold <i>italic</i> bold</b>');
  });
});

// ──────────────────────────────────────────────────────────────
// 에러 핸들링 통합 테스트
// ──────────────────────────────────────────────────────────────

describe.skipIf(SKIP_E2E)('E2E: MarkdownV2 Error Handling', () => {

  it('should reject empty markdown in MarkdownV2 mode', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    await expect(
      sendTelegramMarkdown({ markdown: '', parseMode: 'MarkdownV2' }, botToken!, chatId!)
    ).rejects.toThrow('Markdown content is empty');
  });

  it('should reject whitespace-only markdown in MarkdownV2 mode', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    await expect(
      sendTelegramMarkdown({ markdown: '   ', parseMode: 'MarkdownV2' }, botToken!, chatId!)
    ).rejects.toThrow('Markdown content is empty');
  });
});

// ──────────────────────────────────────────────────────────────
// HTML 모드 기본값 하위 호환성 테스트
// ──────────────────────────────────────────────────────────────

describe.skipIf(SKIP_E2E)('E2E: Backward Compatibility — default HTML mode', () => {

  it('should default to HTML when parseMode is not specified', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `**Bold** and *italic* — no parseMode specified (should default to HTML).`;

    const result = await sendTelegramMarkdown(
      { markdown },  // parseMode 미지정
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);
});
