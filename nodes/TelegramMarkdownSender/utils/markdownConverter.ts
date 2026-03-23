/**
 * Markdown conversion router
 *
 * Single entry point for converting Markdown to Telegram format.
 * Routes to HTML or MarkdownV2 converter based on parseMode.
 */

import { markdownToTelegramHTML } from './markdownToTelegram';
import { markdownToTelegramV2 } from './markdownToMarkdownV2';

export type ParseMode = 'HTML' | 'MarkdownV2';

/**
 * Convert Markdown to specified Telegram format
 */
export function convertMarkdown(markdown: string, parseMode: ParseMode = 'HTML'): string {
  switch (parseMode) {
    case 'MarkdownV2':
      return markdownToTelegramV2(markdown);
    case 'HTML':
    default:
      return markdownToTelegramHTML(markdown);
  }
}
