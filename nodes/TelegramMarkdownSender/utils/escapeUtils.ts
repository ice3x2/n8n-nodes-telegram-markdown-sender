/**
 * Escape utilities for Telegram message formatting
 *
 * Single source of truth for all escape functions.
 * Both HTML and MarkdownV2 escape functions live here.
 */

/**
 * Escape HTML special characters for Telegram HTML parse mode
 */
export function escapeHTML(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Escape special characters for Telegram MarkdownV2 parse mode
 * Characters: _ * [ ] ( ) ~ ` > # + - = | { } . !
 */
export function escapeMarkdownV2(text: string): string {
  // eslint-disable-next-line no-useless-escape
  return text.replace(/[_*\[\]()~`>#\+\-=|{}.!\\]/g, '\\$&');
}

/**
 * Escape characters inside MarkdownV2 code/pre blocks
 * Only backtick and backslash need escaping inside code
 */
export function escapeMarkdownV2InCode(text: string): string {
  return text.replace(/[`\\]/g, '\\$&');
}

/**
 * Escape characters inside MarkdownV2 inline link URLs
 * Only closing parenthesis and backslash need escaping inside URLs
 */
export function escapeMarkdownV2InUrl(text: string): string {
  return text.replace(/[)\\]/g, '\\$&');
}
