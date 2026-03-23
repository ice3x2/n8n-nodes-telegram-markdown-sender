# Release Notes — v0.1.0

## n8n-nodes-telegram-markdown-sender

**An n8n community node for sending Markdown to Telegram — without the escaping headaches.**

### What is this?

If you've ever tried to send Markdown content to Telegram through n8n, you've probably hit the dreaded **"Bad Request: can't parse entities"** error. Telegram's MarkdownV2 format requires escaping 18 special characters, and the rules change depending on whether you're inside a code block, a URL, or body text.

This node handles all of that automatically. Write standard Markdown, and it just works.

### Highlights

- **Zero-config Markdown conversion** — Paste standard Markdown, the node converts it to Telegram-compatible HTML or MarkdownV2 automatically
- **Works great with AI output** — Pipe ChatGPT, Claude, or any LLM output directly to Telegram without escaping issues
- **3 operations in one node:**
  - `Send Message` — Send Markdown messages to any chat/group/channel
  - `Send Photo` — Send photos with Markdown captions (URL or binary)
  - `Convert Only` — Just convert the Markdown, don't send (for chaining with other nodes)
- **Smart message splitting** — Long messages (>4096 chars) automatically split at headings, horizontal rules, or paragraphs with page numbers
- **AI Agent ready** — Flagged as `usableAsTool` so n8n AI agents can use it directly

### Supported Markdown

Headers, bold, italic, underline, strikethrough, inline code, code blocks (with syntax hints), blockquotes, ordered/unordered lists, links, images, tables, and spoiler text.

### Getting Started

1. Install via **Settings > Community Nodes** in n8n
2. Search for `n8n-nodes-telegram-markdown-sender`
3. Create a credential with your Telegram Bot Token
4. Add the node to your workflow and start sending

### Technical Details

- Built on the `marked` library for robust Markdown parsing
- Context-aware escaping: different rules for body text, code blocks, and URLs
- Uses n8n's native `httpRequest` — no external HTTP dependencies
- Supports self-hosted Telegram Bot API servers
- Forum/topic targeting via `messageThreadId`
- MIT licensed

### Links

- [GitHub Repository](https://github.com/ice3x2/n8n-nodes-telegram-markdown-sender)
- [npm Package](https://www.npmjs.com/package/n8n-nodes-telegram-markdown-sender)
