/* eslint-disable @typescript-eslint/no-explicit-any */
import { marked } from 'marked';
import { escapeHTML } from './escapeUtils';

/**
 * Convert Markdown to Telegram HTML format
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
          break;
      }
    }

    return htmlParts.join('\n').trim();
  } catch (error) {
    throw new Error(`Markdown parsing failed: ${(error as Error).message}`);
  }
}

function headingToHTML(token: any): string {
  const depth = token.depth || 1;
  const text = processInlineMarkdown(token.text || '');

  if (depth === 1) return `<b>📌 ${text}</b>`;
  if (depth === 2) return `<b>${text}</b>`;
  return `<b><i>${text}</i></b>`;
}

function paragraphToHTML(token: any): string {
  const text = token.text || '';
  return processInlineMarkdown(text);
}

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

function codeToHTML(token: any): string {
  const code = escapeHTML(token.text || '');
  return `<pre>${code}</pre>`;
}

function blockquoteToHTML(token: any): string {
  const text = processInlineMarkdown(token.text || '');
  return `<blockquote>${text}</blockquote>`;
}

function tableToHTML(token: any): string {
  const header = token.header || [];
  const rows = token.rows || [];
  const lines: string[] = [];

  if (header.length > 0) {
    const headerTexts = header.map((cell: any) =>
      typeof cell === 'string' ? cell : (cell.text || ''),
    );
    lines.push('| ' + headerTexts.join(' | ') + ' |');
    lines.push('|' + header.map(() => '---').join('|') + '|');
  }

  for (const row of rows) {
    const rowTexts = row.map((cell: any) =>
      typeof cell === 'string' ? cell : (cell.text || ''),
    );
    lines.push('| ' + rowTexts.join(' | ') + ' |');
  }

  const text = lines.join('\n');
  return `<pre>${escapeHTML(text)}</pre>`;
}

function processInlineMarkdown(text: string): string {
  try {
    const tokens = marked.lexer(text);
    if (tokens.length === 1 && tokens[0].type === 'paragraph' && (tokens[0] as any).tokens) {
      return renderInlineTokens((tokens[0] as any).tokens);
    }
    return escapeHTML(text);
  } catch {
    return escapeHTML(text);
  }
}

function renderInlineTokens(tokens: any[]): string {
  let result = tokens.map((token) => renderInlineToken(token)).join('');
  result = result.replace(/\|\|([^|]+)\|\|/g, (_match: string, content: string) => {
    return `<tg-spoiler>${content}</tg-spoiler>`;
  });
  return result;
}

function renderInlineToken(token: any): string {
  switch (token.type) {
    case 'strong': {
      const inner = renderInlineTokens(token.tokens || []);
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
      return escapeHTML(token.text);
    default:
      return escapeHTML(token.raw || token.text || '');
  }
}
