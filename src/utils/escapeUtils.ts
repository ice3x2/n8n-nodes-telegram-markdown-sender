/**
 * Escape utilities for Telegram message formatting
 *
 * Single source of truth for all escape functions.
 * Both HTML and MarkdownV2 escape functions live here.
 */

/**
 * Escape HTML special characters for Telegram HTML parse mode
 * Handles all special characters that could break HTML parsing
 *
 * @param text - Raw text to escape
 * @returns HTML-escaped text safe for Telegram
 */
export function escapeHTML(text: string): string {
  // Order matters: & must be first to avoid double-escaping
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')  // Double quote
    .replace(/'/g, '&#39;');  // Single quote / apostrophe
}

/**
 * Escape special characters for Telegram MarkdownV2 parse mode
 * All 18 special characters must be escaped with backslash in normal text
 *
 * Characters: _ * [ ] ( ) ~ ` > # + - = | { } . !
 *
 * @param text - Raw text to escape
 * @returns MarkdownV2-escaped text
 */
export function escapeMarkdownV2(text: string): string {
  return text.replace(/[_*\[\]()~`>#\+\-=|{}.!\\]/g, '\\$&');
}

/**
 * Escape characters inside MarkdownV2 code/pre blocks
 * Only backtick and backslash need escaping inside code
 *
 * @param text - Text inside code block
 * @returns Escaped text for code context
 */
export function escapeMarkdownV2InCode(text: string): string {
  return text.replace(/[`\\]/g, '\\$&');
}

/**
 * Escape characters inside MarkdownV2 inline link URLs
 * Only closing parenthesis and backslash need escaping inside URLs
 *
 * @param text - URL text
 * @returns Escaped text for URL context
 */
export function escapeMarkdownV2InUrl(text: string): string {
  return text.replace(/[)\\]/g, '\\$&');
}
