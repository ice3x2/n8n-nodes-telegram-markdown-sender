/**
 * Markdown conversion router
 *
 * Single entry point for converting Markdown to Telegram format.
 * Routes to HTML or MarkdownV2 converter based on parseMode.
 *
 * No conversion logic here — only routing.
 */

import { markdownToTelegramHTML } from './markdownToTelegram.js';
import { markdownToTelegramV2 } from './markdownToMarkdownV2.js';

export type ParseMode = 'HTML' | 'MarkdownV2';

/**
 * Convert Markdown to specified Telegram format
 *
 * @param markdown - Standard Markdown text
 * @param parseMode - Target format ('HTML' or 'MarkdownV2'), defaults to 'HTML'
 * @returns Converted text suitable for Telegram API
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
