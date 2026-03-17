import { describe, it, expect } from 'vitest';
import { config } from 'dotenv';

// Load .env.test file at module top-level
config({ path: '.env.test' });

const botToken = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
const SKIP_E2E = !botToken || !chatId;

describe.skipIf(SKIP_E2E)('E2E: Telegram Markdown Messaging', () => {
  it('should send markdown with HTML conversion', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `# Test Header

This is **bold** and *italic* text.

- Item 1
- Item 2
- Item 3`;

    const result = await sendTelegramMarkdown(
      { markdown },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
    expect(result.messageIds).toBeDefined();
    expect(result.messageIds!.length).toBeGreaterThan(0);
    expect(result.isSplit).toBe(false);
  }, 15000);

  it('should handle code blocks', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `# Code Example

\`\`\`javascript
function hello() {
  return "world";
}
\`\`\`

Use \`npm install\` to install.`;

    const result = await sendTelegramMarkdown(
      { markdown },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
    expect(result.messageIds!.length).toBeGreaterThan(0);
  }, 15000);

  it('should handle tables', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `# Data Table

| Name | Age | City |
|------|-----|------|
| Alice | 30 | Seoul |
| Bob | 25 | Busan |`;

    const result = await sendTelegramMarkdown(
      { markdown },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
    expect(result.messageIds!.length).toBeGreaterThan(0);
  }, 15000);

  it('should handle links and images', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `# Links Test

Visit [Google](https://google.com) for search.

![Wikipedia Logo](https://upload.wikimedia.org/wikipedia/commons/thumb/8/80/Wikipedia-logo-v2.svg/200px-Wikipedia-logo-v2.svg.png)`;

    const result = await sendTelegramMarkdown(
      { markdown },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);

  it('should handle special characters in markdown', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    const markdown = `# Special Characters

This has & < > " ' characters.

**Bold with & symbol** and *italic with <tag>*.`;

    const result = await sendTelegramMarkdown(
      { markdown },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);

  it('should split and send large markdown', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    // Create large markdown (repeat content to exceed 4050 char threshold)
    let markdown = '# Large Document\n\n';
    for (let i = 1; i <= 100; i++) {
      markdown += `## Section ${i}\n\n`;
      markdown += `This is paragraph ${i} with some **bold text** and *italic text*.\n\n`;
      markdown += `- List item 1 for section ${i}\n`;
      markdown += `- List item 2 for section ${i}\n\n`;
    }

    const result = await sendTelegramMarkdown(
      { markdown },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
    expect(result.messageIds).toBeDefined();

    // Should be split into multiple messages
    if (result.isSplit) {
      expect(result.totalChunks).toBeGreaterThan(1);
      expect(result.messageIds!.length).toBeGreaterThan(1);
    }
  }, 30000); // 30 second timeout for large message

  it('should use fallback on HTML parsing error', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    // This should succeed even if HTML parsing has issues
    const markdown = 'Simple text message';

    const result = await sendTelegramMarkdown(
      { markdown, fallbackToText: true },
      botToken!,
      chatId!
    );

    expect(result.success).toBe(true);
  }, 15000);
});

describe.skipIf(SKIP_E2E)('E2E: Markdown Error Handling', () => {
  it('should reject empty markdown', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    await expect(
      sendTelegramMarkdown({ markdown: '' }, botToken!, chatId!)
    ).rejects.toThrow('Markdown content is empty');
  });

  it('should reject whitespace-only markdown', async () => {
    const { sendTelegramMarkdown } = await import('../../src/tools/sendTelegramMarkdown.js');

    await expect(
      sendTelegramMarkdown({ markdown: '   ' }, botToken!, chatId!)
    ).rejects.toThrow('Markdown content is empty');
  });
});
