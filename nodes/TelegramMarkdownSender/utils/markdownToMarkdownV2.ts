/* eslint-disable @typescript-eslint/no-explicit-any */
import { marked } from 'marked';
import { escapeMarkdownV2, escapeMarkdownV2InCode, escapeMarkdownV2InUrl } from './escapeUtils';

/**
 * Convert Markdown to Telegram MarkdownV2 format
 */
export function markdownToTelegramV2(markdown: string): string {
  if (!markdown || markdown.trim() === '') {
    throw new Error('Markdown content is empty');
  }

  try {
    const tokens = marked.lexer(markdown);
    const parts: string[] = [];

    for (const token of tokens) {
      switch (token.type) {
        case 'heading':
          parts.push(headingToV2(token as any));
          break;
        case 'paragraph':
          parts.push(paragraphToV2(token as any));
          break;
        case 'table':
          parts.push(tableToV2(token as any));
          break;
        case 'list':
          parts.push(listToV2(token as any));
          break;
        case 'code':
          parts.push(codeToV2(token as any));
          break;
        case 'blockquote':
          parts.push(blockquoteToV2(token as any));
          break;
        case 'space':
          parts.push('');
          break;
        default:
          break;
      }
    }

    return parts.join('\n').trim();
  } catch (error) {
    throw new Error(`MarkdownV2 conversion failed: ${(error as Error).message}`);
  }
}

function headingToV2(token: any): string {
  const text = renderInlineTokensV2(token.tokens || []);
  return `*${text}*`;
}

function paragraphToV2(token: any): string {
  if (token.tokens && Array.isArray(token.tokens)) {
    return renderInlineTokensV2(token.tokens);
  }
  return escapeMarkdownV2(token.text || '');
}

function listToV2(token: any): string {
  const items = token.items || [];
  return items
    .map((item: any, index: number) => {
      const text = renderInlineTokensV2(item.tokens || []);
      const prefix = token.ordered ? `${index + 1}\\.` : '\\-';
      return `${prefix} ${text}`;
    })
    .join('\n');
}

function codeToV2(token: any): string {
  const code = escapeMarkdownV2InCode(token.text || '');
  const lang = token.lang || '';
  return `\`\`\`${lang}\n${code}\n\`\`\``;
}

function blockquoteToV2(token: any): string {
  const text = token.text || '';
  const lines = text.split('\n');
  return lines.map((line: string) => `>${escapeMarkdownV2(line)}`).join('\n');
}

function tableToV2(token: any): string {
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
  return `\`\`\`\n${escapeMarkdownV2InCode(text)}\n\`\`\``;
}

function renderInlineTokensV2(tokens: any[]): string {
  return tokens.map((token) => renderInlineTokenV2(token)).join('');
}

function renderInlineTokenV2(token: any): string {
  switch (token.type) {
    case 'strong': {
      const inner = renderInlineTokensV2(token.tokens || []);
      if (token.raw && token.raw.startsWith('__')) {
        return `__${inner}__`;
      }
      return `*${inner}*`;
    }
    case 'em':
      return `_${renderInlineTokensV2(token.tokens || [])}_`;
    case 'codespan':
      return `\`${escapeMarkdownV2InCode(token.text)}\``;
    case 'del':
      return `~${renderInlineTokensV2(token.tokens || [])}~`;
    case 'link':
      return `[${renderInlineTokensV2(token.tokens || [])}](${escapeMarkdownV2InUrl(token.href)})`;
    case 'image':
      return `![${escapeMarkdownV2(token.text)}](${escapeMarkdownV2InUrl(token.href)})`;
    case 'br':
      return '\n';
    case 'escape':
      return escapeMarkdownV2(token.text);
    case 'text':
      return processTextV2(token.text);
    case 'html':
      return escapeMarkdownV2(token.text);
    default:
      return escapeMarkdownV2(token.raw || token.text || '');
  }
}

function processTextV2(text: string): string {
  const spoilerPlaceholders: string[] = [];
  let processed = text.replace(/\|\|([^|]+)\|\|/g, (_match, content) => {
    const idx = spoilerPlaceholders.length;
    spoilerPlaceholders.push(`||${escapeMarkdownV2(content)}||`);
    return `\x00SPOILER${idx}\x00`;
  });

  processed = escapeMarkdownV2(processed);

  for (let i = 0; i < spoilerPlaceholders.length; i++) {
    processed = processed.replace(`\x00SPOILER${i}\x00`, spoilerPlaceholders[i]);
  }

  return processed;
}
