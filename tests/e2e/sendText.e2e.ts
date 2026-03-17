import { describe, it, expect } from 'vitest';
import { config } from 'dotenv';

// Load .env.test file at module top-level
config({ path: '.env.test' });

const botToken = process.env.TELEGRAM_BOT_TOKEN;
const chatId = process.env.TELEGRAM_CHAT_ID;
const SKIP_E2E = !botToken || !chatId;

describe.skipIf(SKIP_E2E)('E2E: Telegram Text Messaging', () => {
  it('should send plain text message', async () => {
    const { sendTelegramText } = await import('../../src/tools/sendTelegramText.js');

    const timestamp = new Date().toISOString();
    const result = await sendTelegramText(
      { text: `✅ E2E Unit Test: sendText - ${timestamp}` },
      botToken!,
      chatId!
    );

    expect(result).toBeDefined();
    expect(result.message_id).toBeGreaterThan(0);
    expect(result.chat).toBeDefined();
    expect(result.chat.id).toBe(parseInt(chatId!, 10));
  }, 15000);

  it('should handle text with emojis', async () => {
    const { sendTelegramText } = await import('../../src/tools/sendTelegramText.js');

    const emojiText = '🎉 Test with emojis! ✅ 🚀 💡';
    const result = await sendTelegramText(
      { text: emojiText },
      botToken!,
      chatId!
    );

    expect(result.message_id).toBeGreaterThan(0);
  }, 15000);

  it('should handle multi-line text', async () => {
    const { sendTelegramText } = await import('../../src/tools/sendTelegramText.js');

    const multiLineText = `Line 1
Line 2
Line 3
Line 4`;

    const result = await sendTelegramText(
      { text: multiLineText },
      botToken!,
      chatId!
    );

    expect(result.message_id).toBeGreaterThan(0);
  }, 15000);

  it('should handle long text message (4000 chars)', async () => {
    const { sendTelegramText } = await import('../../src/tools/sendTelegramText.js');

    const longText = 'A'.repeat(4000);
    const result = await sendTelegramText(
      { text: longText },
      botToken!,
      chatId!
    );

    expect(result.message_id).toBeGreaterThan(0);
  }, 15000);

  it('should handle text with special characters', async () => {
    const { sendTelegramText } = await import('../../src/tools/sendTelegramText.js');

    const specialText = 'Special chars: & < > " \' @ # $ % ^ *';
    const result = await sendTelegramText(
      { text: specialText },
      botToken!,
      chatId!
    );

    expect(result.message_id).toBeGreaterThan(0);
  }, 15000);
});

describe.skipIf(SKIP_E2E)('E2E: Error Handling', () => {
  it('should reject empty text', async () => {
    const { sendTelegramText } = await import('../../src/tools/sendTelegramText.js');

    await expect(
      sendTelegramText({ text: '' }, botToken!, chatId!)
    ).rejects.toThrow('Text cannot be empty');
  });

  it('should reject whitespace-only text', async () => {
    const { sendTelegramText } = await import('../../src/tools/sendTelegramText.js');

    await expect(
      sendTelegramText({ text: '   ' }, botToken!, chatId!)
    ).rejects.toThrow('Text cannot be empty');
  });
});
