# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2025-03-23

### Added

- Initial release of n8n-nodes-telegram-markdown-sender
- **Send Message** operation with automatic Markdown to MarkdownV2/HTML conversion
- **Send Photo** operation with Markdown caption support (URL and binary data)
- **Convert Only** operation for format conversion without sending
- Markdown conversion engine powered by `marked` lexer
  - Headings, bold, italic, underline, strikethrough
  - Inline code, fenced code blocks with language hints
  - Blockquotes, ordered and unordered lists
  - Links, images, tables (rendered as preformatted blocks)
  - Spoiler syntax (`||text||`)
- Context-aware MarkdownV2 escaping (body text, code blocks, URLs)
- HTML output mode with full Telegram HTML tag support
- Smart message splitting for messages over 4096 characters
  - Splits at natural break points (horizontal rules, headings, paragraphs)
  - Automatic page numbering (`[1/N]`, `[2/N]`)
  - Rate-limit-aware delays between chunks
- Custom credential type with bot token validation (`getMe` test)
- Self-hosted Telegram Bot API support via configurable base URL
- Forum topic targeting via `messageThreadId`
- AI Tool node compatibility (`usableAsTool: true`)
- Optional fields: disable link preview, disable notification, reply to message, protect content, reply markup (custom keyboard), spoiler overlay for photos
- E2E test suite against real Telegram API

[0.1.0]: https://github.com/ice3x2/n8n-nodes-telegram-markdown-sender/releases/tag/v0.1.0
