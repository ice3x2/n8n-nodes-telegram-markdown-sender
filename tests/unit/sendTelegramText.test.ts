import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock axios configuration (must be declared before imports)
vi.mock('../../src/utils/axiosConfig.js', () => ({
  getTelegramAxios: vi.fn(),
  TELEGRAM_TEXT_TIMEOUT: 10000
}));

// Mock logger
vi.mock('../../src/utils/logger.js', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn()
  }
}));

import { sendTelegramText } from '../../src/tools/sendTelegramText.js';
import { getTelegramAxios } from '../../src/utils/axiosConfig.js';

describe('sendTelegramText', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('successful message sending', () => {
    it('should return message_id on success', async () => {
      const mockPost = vi.fn().mockResolvedValue({
        data: {
          ok: true,
          result: {
            message_id: 12345,
            chat: { id: 123456 },
            text: 'Hello'
          }
        }
      });

      vi.mocked(getTelegramAxios).mockReturnValue({ post: mockPost } as any);

      const result = await sendTelegramText(
        { text: 'Hello' },
        'fake-token',
        '123456'
      );

      expect(result.message_id).toBe(12345);
      expect(mockPost).toHaveBeenCalledWith(
        'https://api.telegram.org/botfake-token/sendMessage',
        { chat_id: '123456', text: 'Hello' },
        { timeout: 10000 }
      );
    });

    it('should use custom chatId when provided', async () => {
      const mockPost = vi.fn().mockResolvedValue({
        data: {
          ok: true,
          result: { message_id: 12345 }
        }
      });

      vi.mocked(getTelegramAxios).mockReturnValue({ post: mockPost } as any);

      await sendTelegramText(
        { text: 'Hello', chatId: '999999' },
        'token',
        '123456'
      );

      expect(mockPost).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ chat_id: '999999' }),
        expect.any(Object)
      );
    });

    it('should send multi-line text', async () => {
      const mockPost = vi.fn().mockResolvedValue({
        data: { ok: true, result: { message_id: 12345 } }
      });

      vi.mocked(getTelegramAxios).mockReturnValue({ post: mockPost } as any);

      const multiLineText = 'Line 1\nLine 2\nLine 3';
      await sendTelegramText({ text: multiLineText }, 'token', 'chat');

      expect(mockPost).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ text: multiLineText }),
        expect.any(Object)
      );
    });
  });

  describe('input validation', () => {
    it('should throw on empty text', async () => {
      await expect(
        sendTelegramText({ text: '' }, 'token', 'chat')
      ).rejects.toThrow('Text cannot be empty');
    });

    it('should throw on whitespace-only text', async () => {
      await expect(
        sendTelegramText({ text: '   ' }, 'token', 'chat')
      ).rejects.toThrow('Text cannot be empty');
    });

    it('should throw on missing botToken', async () => {
      await expect(
        sendTelegramText({ text: 'Hello' }, '', 'chat')
      ).rejects.toThrow('Bot token and chat ID are required');
    });

    it('should throw on missing chatId', async () => {
      await expect(
        sendTelegramText({ text: 'Hello' }, 'token', '')
      ).rejects.toThrow('Bot token and chat ID are required');
    });
  });

  describe('error handling', () => {
    it('should handle Telegram API errors', async () => {
      const mockPost = vi.fn().mockResolvedValue({
        data: {
          ok: false,
          description: 'Bad Request: chat not found'
        }
      });

      vi.mocked(getTelegramAxios).mockReturnValue({ post: mockPost } as any);

      await expect(
        sendTelegramText({ text: 'Hello' }, 'token', 'chat')
      ).rejects.toThrow('Telegram API error: Bad Request: chat not found');
    });

    it('should handle network timeout errors', async () => {
      const timeoutError: any = new Error('timeout of 10000ms exceeded');
      timeoutError.code = 'ETIMEDOUT';

      const mockPost = vi.fn().mockRejectedValue(timeoutError);
      vi.mocked(getTelegramAxios).mockReturnValue({ post: mockPost } as any);

      await expect(
        sendTelegramText({ text: 'Hello' }, 'token', 'chat')
      ).rejects.toThrow('Network timeout');
    });

    it('should handle connection abort errors', async () => {
      const abortError: any = new Error('request aborted');
      abortError.code = 'ECONNABORTED';

      const mockPost = vi.fn().mockRejectedValue(abortError);
      vi.mocked(getTelegramAxios).mockReturnValue({ post: mockPost } as any);

      await expect(
        sendTelegramText({ text: 'Hello' }, 'token', 'chat')
      ).rejects.toThrow('Network timeout');
    });

    it('should handle API response errors', async () => {
      const apiError: any = new Error('API Error');
      apiError.response = {
        data: { description: 'Invalid token' }
      };

      const mockPost = vi.fn().mockRejectedValue(apiError);
      vi.mocked(getTelegramAxios).mockReturnValue({ post: mockPost } as any);

      await expect(
        sendTelegramText({ text: 'Hello' }, 'token', 'chat')
      ).rejects.toThrow('Invalid token');
    });

    it('should handle generic network errors', async () => {
      const networkError: any = new Error('Network error');
      networkError.code = 'ENOTFOUND';

      const mockPost = vi.fn().mockRejectedValue(networkError);
      vi.mocked(getTelegramAxios).mockReturnValue({ post: mockPost } as any);

      await expect(
        sendTelegramText({ text: 'Hello' }, 'token', 'chat')
      ).rejects.toThrow('Send failed: Network error (code: ENOTFOUND)');
    });
  });

  describe('special characters', () => {
    it('should handle text with emojis', async () => {
      const mockPost = vi.fn().mockResolvedValue({
        data: { ok: true, result: { message_id: 12345 } }
      });

      vi.mocked(getTelegramAxios).mockReturnValue({ post: mockPost } as any);

      const emojiText = '✅ Success! 🎉';
      await sendTelegramText({ text: emojiText }, 'token', 'chat');

      expect(mockPost).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ text: emojiText }),
        expect.any(Object)
      );
    });

    it('should handle text with special characters', async () => {
      const mockPost = vi.fn().mockResolvedValue({
        data: { ok: true, result: { message_id: 12345 } }
      });

      vi.mocked(getTelegramAxios).mockReturnValue({ post: mockPost } as any);

      const specialText = 'A & B < C > D "quote" \'apostrophe\'';
      await sendTelegramText({ text: specialText }, 'token', 'chat');

      expect(mockPost).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ text: specialText }),
        expect.any(Object)
      );
    });
  });
});
