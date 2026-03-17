import { marked } from 'marked';
import { escapeHTML } from '../utils/escapeUtils.js';

/**
 * Convert Markdown to Telegram HTML format
 *
 * @param markdown - Markdown text to convert
 * @returns HTML string suitable for Telegram
 * @throws Error if markdown is empty or parsing fails
 */
export function markdownToTelegramHTML(markdown: string): string {
  if (!markdown || markdown.trim() === '') {
    throw new Error('Markdown content is empty');
  }

  try {
    const tokens = marked.lexer(markdown);
    const htmlParts: string[] = [];

    for (const token of tokens) {
      switch (token.type) {
        case 'heading':
          htmlParts.push(headingToHTML(token as any));
          break;
        case 'paragraph':
          htmlParts.push(paragraphToHTML(token as any));
          break;
        case 'table':
          htmlParts.push(tableToHTML(token as any));
          break;
        case 'list':
          htmlParts.push(listToHTML(token as any));
          break;
        case 'code':
          htmlParts.push(codeToHTML(token as any));
          break;
        case 'blockquote':
          htmlParts.push(blockquoteToHTML(token as any));
          break;
        case 'space':
          htmlParts.push('');
          break;
        default:
          // Ignore unknown token types
          break;
      }
    }

    return htmlParts.join('\n').trim();
  } catch (error) {
    throw new Error(`Markdown parsing failed: ${(error as Error).message}`);
  }
}

/**
 * Convert heading token to HTML
 */
function headingToHTML(token: any): string {
  const depth = token.depth || 1;
  const text = processInlineMarkdown(token.text || '');

  if (depth === 1) return `<b>📌 ${text}</b>`;
  if (depth === 2) return `<b>${text}</b>`;
  return `<b><i>${text}</i></b>`;
}

/**
 * Convert paragraph token to HTML
 */
function paragraphToHTML(token: any): string {
  let text = token.text || '';
  text = processInlineMarkdown(text);
  return text;
}

/**
 * Convert list token to HTML
 */
function listToHTML(token: any): string {
  const items = token.items || [];
  const lines: string[] = [];

  items.forEach((item: any, index: number) => {
    let text = item.text || '';
    text = processInlineMarkdown(text);

    const prefix = token.ordered ? `${index + 1}. ` : '• ';
    lines.push(prefix + text);
  });

  return lines.join('\n');
}

/**
 * Convert code token to HTML
 */
function codeToHTML(token: any): string {
  const code = escapeHTML(token.text || '');
  return `<pre>${code}</pre>`;
}

/**
 * Convert blockquote token to HTML
 */
function blockquoteToHTML(token: any): string {
  const text = processInlineMarkdown(token.text || '');
  return `<blockquote>${text}</blockquote>`;
}

/**
 * Convert table token to HTML (render as preformatted text)
 * Telegram doesn't support HTML tables, so render as a code block to preserve layout
 *
 * Marked parses table cells as objects: { text: string, tokens: [...], align?: string, header?: boolean }
 * We need to extract the text property from each cell object
 */
function tableToHTML(token: any): string {
  // `token` structure from marked table: { header: object[], rows: object[][] }
  const header = token.header || [];
  const rows = token.rows || [];

  // Build lines with pipe separators to preserve table structure
  const lines: string[] = [];
  if (header.length > 0) {
    // Extract text from header cell objects: { text: "Name", tokens: [...], ... }
    const headerTexts = header.map((cell: any) => {
      return typeof cell === 'string' ? cell : (cell.text || '');
    });
    lines.push('| ' + headerTexts.join(' | ') + ' |');
    lines.push('|' + header.map(() => '---').join('|') + '|');
  }

  for (const row of rows) {
    // Extract text from each cell object in the row: { text: "Alice", tokens: [...], ... }
    const rowTexts = row.map((cell: any) => {
      return typeof cell === 'string' ? cell : (cell.text || '');
    });
    lines.push('| ' + rowTexts.join(' | ') + ' |');
  }

  const text = lines.join('\n');
  return `<pre>${escapeHTML(text)}</pre>`;
}

/**
 * Process inline markdown formatting using marked's inline token stream.
 *
 * Uses marked.lexer() to parse inline tokens, enabling proper nested formatting
 * (e.g., **bold _italic_ bold**). Falls back to plain escaping for unrecognized tokens.
 *
 * Supports: **bold**, *italic*, __underline__, ~~strikethrough~~, ||spoiler||,
 *           `code`, [link](url), ![alt](url)
 */
function processInlineMarkdown(text: string): string {
  try {
    const tokens = marked.lexer(text);
    // marked wraps inline content in a paragraph token
    if (tokens.length === 1 && tokens[0].type === 'paragraph' && (tokens[0] as any).tokens) {
      return renderInlineTokens((tokens[0] as any).tokens);
    }
    // If not a simple paragraph, fall back to escaping
    return escapeHTML(text);
  } catch {
    return escapeHTML(text);
  }
}

/**
 * Recursively render an array of marked inline tokens to Telegram HTML.
 * After rendering all tokens, applies post-processing for patterns that
 * marked doesn't natively support (e.g., ||spoiler||).
 */
function renderInlineTokens(tokens: any[]): string {
  let result = tokens.map(token => renderInlineToken(token)).join('');
  // Post-process: ||spoiler|| → <tg-spoiler> (across token boundaries)
  result = result.replace(/\|\|([^|]+)\|\|/g, (_match: string, content: string) => {
    return `<tg-spoiler>${content}</tg-spoiler>`;
  });
  return result;
}

/**
 * Render a single marked inline token to Telegram HTML.
 *
 * Distinguishes __underline__ from **bold** by inspecting the raw marker.
 * Handles spoiler (||text||) via regex on text nodes since marked doesn't
 * natively support it.
 */
function renderInlineToken(token: any): string {
  switch (token.type) {
    case 'strong': {
      const inner = renderInlineTokens(token.tokens || []);
      // Distinguish __underline__ from **bold** via raw marker
      if (token.raw && token.raw.startsWith('__')) {
        return `<u>${inner}</u>`;
      }
      return `<b>${inner}</b>`;
    }
    case 'em':
      return `<i>${renderInlineTokens(token.tokens || [])}</i>`;
    case 'codespan':
      return `<code>${escapeHTML(token.text)}</code>`;
    case 'del':
      return `<s>${renderInlineTokens(token.tokens || [])}</s>`;
    case 'link':
      return `<a href="${escapeHTML(token.href)}">${renderInlineTokens(token.tokens || [])}</a>`;
    case 'image':
      return `🖼️ <a href="${escapeHTML(token.href)}">${escapeHTML(token.text)}</a>`;
    case 'br':
      return '\n';
    case 'escape':
      return escapeHTML(token.text);
    case 'text':
      return escapeHTML(token.text);
    case 'html':
      // marked parses stray HTML tags as html tokens — escape them
      return escapeHTML(token.text);
    default:
      return escapeHTML(token.raw || token.text || '');
  }
}

