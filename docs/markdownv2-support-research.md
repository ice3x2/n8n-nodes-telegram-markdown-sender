# Telegram MarkdownV2 완벽 지원을 위한 연구 보고서

> **작성일**: 2026-03-17
> **대상 프로젝트**: telegram-chat-bot-mcp
> **목적**: MarkdownV2 parse_mode 완벽 지원을 위한 스펙 분석 및 구현 전략

---

## 1. Telegram MarkdownV2 스펙 전체 정리

### 1.1 지원 엔티티 전체 목록

#### 텍스트 스타일링

| 엔티티 | MarkdownV2 구문 | HTML 대응 | 비고 |
|--------|-----------------|----------|------|
| **Bold** | `*bold text*` | `<b>` | |
| **Italic** | `_italic text_` | `<i>` | |
| **Underline** | `__underline__` | `<u>` | MarkdownV2/HTML 전용 |
| **Strikethrough** | `~strikethrough~` | `<s>` | MarkdownV2/HTML 전용 |
| **Spoiler** | `\|\|spoiler\|\|` | `<tg-spoiler>` | MarkdownV2/HTML 전용 |

#### 코드

| 엔티티 | MarkdownV2 구문 | 비고 |
|--------|-----------------|------|
| **Inline code** | `` `code` `` | |
| **Code block** | ` ```code``` ` | |
| **Code block (언어 지정)** | ` ```python\ncode``` ` | |

#### 링크 및 멘션

| 엔티티 | MarkdownV2 구문 | 비고 |
|--------|-----------------|------|
| **Inline URL** | `[text](http://example.com/)` | |
| **User mention** | `[user](tg://user?id=123456789)` | |
| **Custom emoji** | `![](tg://emoji?id=5368324170671202286)` | Premium 봇 전용 |

#### 블록 인용

| 엔티티 | MarkdownV2 구문 | 비고 |
|--------|-----------------|------|
| **Blockquote** | 각 줄 앞에 `>` | MarkdownV2/HTML 전용 |
| **Expandable blockquote** | `**>` 시작, 마지막 줄 `\|\|`로 종료 | MarkdownV2/HTML 전용 |

#### 날짜/시간 (최신 추가)

| 엔티티 | MarkdownV2 구문 | 비고 |
|--------|-----------------|------|
| **date_time** | `![표시텍스트](tg://time?unix=TIMESTAMP&format=wDT)` | 사용자 로컬 시간 표시 |

### 1.2 이스케이프 규칙 (가장 중요)

#### 일반 텍스트에서 반드시 이스케이프해야 하는 18개 특수문자

```
_ * [ ] ( ) ~ ` > # + - = | { } . !
```

리터럴 텍스트로 사용하려면 앞에 `\`를 붙여야 한다.

#### 컨텍스트별 이스케이프 규칙

| 컨텍스트 | 이스케이프 대상 |
|----------|--------------|
| **일반 텍스트** | 18개 특수문자 전부 |
| **`pre`/`code` 엔티티 내부** | `` ` ``과 `\`만 |
| **인라인 링크 URL `(...)` 내부** | `)`과 `\`만 |
| **커스텀 이모지 URL 내부** | `)`과 `\`만 |

**핵심**: 단 하나의 미이스케이프 특수문자로도 **전체 메시지 파싱이 실패**하여 400 Bad Request 반환.

### 1.3 중첩 포맷팅 규칙

- 두 엔티티가 공통 문자를 공유하면, 하나가 다른 하나에 **완전히 포함**되어야 함 (부분 겹침 불가)
- `code`와 `pre`는 다른 엔티티 안에 포함되거나 다른 엔티티를 포함할 수 없음
- `blockquote`는 중첩 불가, 내부에 텍스트 스타일링은 가능

#### italic/underline 모호성 해결

`___`는 항상 underline 시작/끝으로 해석됨:
- `___italic underline___` 대신 → `___italic underline_**__` (빈 bold `**`를 구분자로 삽입)

### 1.4 HTML 모드와의 비교

| 항목 | MarkdownV2 | HTML |
|------|-----------|------|
| 이스케이프 대상 | 18개 특수문자 (`\` 접두사) | 3개만 (`&lt;`, `&gt;`, `&amp;`) |
| 이스케이프 난이도 | 매우 까다로움 | 상대적으로 쉬움 |
| underline/italic 모호성 | 있음 (빈 bold 구분자 필요) | 없음 (`<u><i>` 명확) |
| Spoiler | `\|\|text\|\|` | `<tg-spoiler>text</tg-spoiler>` |
| Expandable blockquote | `**>...` + `\|\|` | `<blockquote expandable>` |

---

## 2. 현재 프로젝트 구현 분석

### 2.1 아키텍처 개요

현재 구현은 **HTML-first 전략**을 사용:

```
Markdown Input
    ↓
marked.lexer() [토큰화]
    ↓
토큰 타입별 분기 (heading, paragraph, list, code, blockquote, table)
    ↓
타입별 HTML 변환기
    ↓
processInlineMarkdown() [인라인 포맷팅]
    ↓
HTML 출력 (parse_mode: 'HTML')
```

### 2.2 현재 지원 현황

| 기능 | Markdown 입력 | HTML 출력 | 상태 |
|------|-------------|-----------|------|
| Bold | `**text**` | `<b>text</b>` | ✅ 지원 |
| Italic | `*text*` | `<i>text</i>` | ✅ 지원 |
| Inline code | `` `code` `` | `<code>code</code>` | ✅ 지원 |
| Code block | ` ```code``` ` | `<pre>code</pre>` | ✅ 지원 |
| Link | `[text](url)` | `<a href="url">text</a>` | ✅ 지원 |
| Image | `![alt](url)` | 이모지 + `<a>` 링크 | ✅ 지원 (커스텀) |
| Heading | `# H1` | `<b>📌 Title</b>` | ✅ 지원 (커스텀) |
| List | `- item` | `• item` | ✅ 지원 |
| Table | `\| A \| B \|` | `<pre>` 고정폭 | ✅ 지원 |
| Blockquote | `> quote` | `<i>❝ quote</i>` | ⚠️ 커스텀 (네이티브 아님) |
| **Underline** | `__text__` | - | ❌ 미지원 |
| **Strikethrough** | `~~text~~` | - | ❌ 미지원 |
| **Spoiler** | `\|\|text\|\|` | - | ❌ 미지원 |
| **Expandable blockquote** | `**>...` | - | ❌ 미지원 |
| **Custom emoji** | `![](tg://emoji?id=...)` | - | ❌ 미지원 |
| **User mention** | `[user](tg://user?id=...)` | - | ❌ 미지원 |

### 2.3 현재 아키텍처의 강점

1. **HTML 이스케이프 정확**: `&`, `<`, `>`, `"`, `'` 올바른 순서로 이스케이프
2. **실제 HTML 크기 기반 메시지 분할**: `markdownSplitter.ts`가 변환 후 실제 길이 측정
3. **3단계 폴백 체인**: HTML 파싱 실패 → 평문 전송 → 에러 보고
4. **구조화된 로깅**: 모든 단계에서 JSON 형식 로깅
5. **parseMode 인프라 존재**: `sendTelegramWithButtons`, `sendTelegramPhoto`에 `parseMode` 파라미터 이미 존재

### 2.4 현재 아키텍처의 약점

1. **HTML 전용 출력**: `markdownToTelegramHTML()` 함수가 유일한 변환 경로
2. **Regex 기반 인라인 파싱**: 중첩 포맷팅, 인접 포맷팅에서 깨질 수 있음
3. **단일 변환 함수**: 중간 AST 표현 없이 바로 HTML 문자열 생성
4. **send_telegram_markdown 도구**: `parse_mode: 'HTML'`로 하드코딩
5. **MarkdownV2 이스케이프 함수 없음**: 18개 특수문자 이스케이프 미구현

---

## 3. MarkdownV2 완벽 지원 구현 전략

### 3.1 전략 선택: 듀얼 모드 vs MarkdownV2 전용

#### 옵션 A: HTML 모드에서 Telegram 전용 태그 추가 (권장)

기존 HTML 변환 파이프라인을 확장하여 Telegram HTML 전용 태그를 추가 지원.

**장점:**
- 기존 코드 최소 변경
- HTML 이스케이프가 3개뿐이라 안정적
- Telegram HTML이 MarkdownV2의 모든 기능 지원

**단점:**
- MarkdownV2 네이티브 출력 불가

#### 옵션 B: 듀얼 모드 변환기 (AST 기반)

중간 AST 표현을 만들고, HTML과 MarkdownV2 두 가지 출력을 지원.

**장점:**
- 두 모드 모두 완벽 지원
- AST 기반이라 확장성 우수
- 테스트 용이

**단점:**
- 구현 비용이 높음
- MarkdownV2 이스케이프 복잡성

#### 옵션 C: MarkdownV2 네이티브 전용

HTML 파이프라인을 버리고 MarkdownV2로 전면 전환.

**장점:**
- 단일 파이프라인 유지

**단점:**
- 이스케이프 규칙이 매우 까다로워 오류 가능성 높음
- 기존 안정적인 HTML 파이프라인 폐기
- 동적 콘텐츠 처리 시 위험

### 3.2 권장 전략: 옵션 A (HTML 확장) + 옵션 B 부분 적용

**이유:**
1. Telegram HTML은 MarkdownV2의 모든 엔티티를 지원 (`<u>`, `<s>`, `<tg-spoiler>`, `<blockquote>`, `<blockquote expandable>`)
2. HTML 이스케이프가 3개뿐이라 MarkdownV2(18개)보다 안전
3. 기존 파이프라인을 활용하면서 점진적 확장 가능
4. 필요 시 MarkdownV2 출력을 별도 모듈로 추가

### 3.3 구현 로드맵

#### Phase 1: HTML 파이프라인 확장 (1-2일)

**목표**: 누락된 Telegram HTML 엔티티 추가

**변경 대상**: `src/tools/markdownToTelegram.ts`

```typescript
// processInlineMarkdown()에 추가할 패턴들

// 1. Underline: __text__ → <u>text</u>
// ⚠️ 주의: **text**와의 충돌 방지 위해 bold 처리 후에 적용
text = text.replace(/__([^_]+)__/g, (_, content) =>
  `<u>${escapeHTML(content)}</u>`);

// 2. Strikethrough: ~~text~~ → <s>text</s>
text = text.replace(/~~([^~]+)~~/g, (_, content) =>
  `<s>${escapeHTML(content)}</s>`);

// 3. Spoiler: ||text|| → <tg-spoiler>text</tg-spoiler>
text = text.replace(/\|\|([^|]+)\|\|/g, (_, content) =>
  `<tg-spoiler>${escapeHTML(content)}</tg-spoiler>`);
```

**변경 대상**: `src/tools/markdownToTelegram.ts` - `blockquoteToHTML()`

```typescript
// 현재: <i>❝ quote</i> (커스텀)
// 변경: <blockquote>quote</blockquote> (네이티브)
function blockquoteToHTML(token: any): string {
  const text = processInlineMarkdown(token.text || '');
  return `<blockquote>${text}</blockquote>`;
}
```

**인라인 처리 순서 (중요)**:

```typescript
function processInlineMarkdown(text: string): string {
  // 1. 이미지 (![alt](url)) - 링크보다 먼저
  // 2. 링크 ([text](url))
  // 3. 인라인 코드 (`code`) - 내부 포맷팅 방지
  // 4. Bold (**text**)
  // 5. Italic (*text*)
  // 6. Underline (__text__) - Bold 처리 후
  // 7. Strikethrough (~~text~~)
  // 8. Spoiler (||text||)
  return text;
}
```

#### Phase 2: 인라인 파서 개선 (2-3일)

**목표**: Regex 기반 파서를 marked의 인라인 토큰 스트림 활용으로 전환

**이유**: 현재 Regex 방식은 중첩 포맷팅에서 깨질 수 있음

```typescript
// 현재: 문자열 Regex 치환
processInlineMarkdown("**bold _italic_ bold**")
// → Regex가 예측 불가능한 결과 생성

// 개선: marked의 인라인 토큰 사용
import { marked } from 'marked';

function processInlineTokens(tokens: marked.Token[]): string {
  return tokens.map(token => {
    switch (token.type) {
      case 'strong':
        return `<b>${processInlineTokens(token.tokens)}</b>`;
      case 'em':
        return `<i>${processInlineTokens(token.tokens)}</i>`;
      case 'codespan':
        return `<code>${escapeHTML(token.text)}</code>`;
      case 'link':
        return `<a href="${escapeHTML(token.href)}">${processInlineTokens(token.tokens)}</a>`;
      case 'text':
        return escapeHTML(token.text);
      default:
        return escapeHTML(token.raw || '');
    }
  }).join('');
}
```

**이점:**
- marked가 이미 중첩을 올바르게 파싱
- `***bold italic***` → strong > em 토큰으로 분리됨
- 재귀적 처리로 깊은 중첩도 지원

#### Phase 3: MarkdownV2 출력 모듈 추가 (3-5일)

**목표**: MarkdownV2 네이티브 출력 지원

**새 파일**: `src/tools/markdownToMarkdownV2.ts`

```typescript
export function markdownToTelegramMarkdownV2(markdown: string): string {
  const tokens = marked.lexer(markdown);
  return tokens.map(token => convertTokenToV2(token)).join('\n');
}

function escapeMarkdownV2(text: string): string {
  return text.replace(/[_*\[\]()~`>#\+\-=|{}.!\\]/g, '\\$&');
}

function escapeMarkdownV2InCode(text: string): string {
  return text.replace(/[`\\]/g, '\\$&');
}

function escapeMarkdownV2InUrl(text: string): string {
  return text.replace(/[)\\]/g, '\\$&');
}

function convertTokenToV2(token: marked.Token): string {
  switch (token.type) {
    case 'heading':
      return `*${escapeMarkdownV2(token.text)}*`;
    case 'paragraph':
      return processInlineToV2(token.tokens);
    case 'code':
      return `\`\`\`${token.lang || ''}\n${escapeMarkdownV2InCode(token.text)}\n\`\`\``;
    case 'blockquote':
      return token.text.split('\n').map(l => `>${escapeMarkdownV2(l)}`).join('\n');
    case 'list':
      return token.items.map((item, i) =>
        token.ordered
          ? `${i + 1}\\. ${processInlineToV2(item.tokens)}`
          : `\\- ${processInlineToV2(item.tokens)}`
      ).join('\n');
    // ...
  }
}
```

**변경 대상**: `src/server.ts` - `send_telegram_markdown` 도구

```typescript
// parseMode 파라미터 추가
markdown: z.string().describe('Markdown text'),
parseMode: z.enum(['HTML', 'MarkdownV2']).optional()
  .describe('Output parse mode (default: HTML)'),

// 변환 분기
if (parseMode === 'MarkdownV2') {
  const v2Text = markdownToTelegramMarkdownV2(markdown);
  // send with parse_mode: 'MarkdownV2'
} else {
  const html = markdownToTelegramHTML(markdown);
  // send with parse_mode: 'HTML' (기존 로직)
}
```

#### Phase 4: 고급 엔티티 지원 (1-2주)

**목표**: Custom emoji, Expandable blockquote, Date/time 엔티티

**Custom Emoji:**
```typescript
// 입력: ![emoji](tg://emoji?id=5368324170671202286)
// HTML 출력: <tg-emoji emoji-id="5368324170671202286">emoji</tg-emoji>
// MarkdownV2 출력: ![emoji](tg://emoji?id=5368324170671202286)
```

**Expandable Blockquote:**
```typescript
// HTML 출력: <blockquote expandable>content</blockquote>
// MarkdownV2 출력:
// **>첫 번째 줄
// >두 번째 줄
// >숨겨진 줄||
```

**Date/Time:**
```typescript
// 입력: 특수 문법 (프로젝트 자체 정의 필요)
// MarkdownV2 출력: ![22:45 내일](tg://time?unix=1647531900&format=wDT)
```

### 3.4 메시지 분할 전략 업데이트

MarkdownV2 모드 추가 시 `markdownSplitter.ts` 변경 필요:

```typescript
function measureActualSize(markdown: string, parseMode: 'HTML' | 'MarkdownV2'): number {
  if (parseMode === 'MarkdownV2') {
    const v2 = markdownToTelegramMarkdownV2(markdown);
    return v2.length;
  } else {
    const html = markdownToTelegramHTML(markdown);
    return html.length;
  }
}
```

### 3.5 테스트 전략

#### 추가 필요 테스트 케이스

```typescript
// Phase 1 테스트
describe('Underline', () => {
  it('__text__ → <u>text</u>');
  it('escapes HTML in underlined text');
});

describe('Strikethrough', () => {
  it('~~text~~ → <s>text</s>');
  it('escapes HTML in strikethrough text');
});

describe('Spoiler', () => {
  it('||text|| → <tg-spoiler>text</tg-spoiler>');
});

describe('Native Blockquote', () => {
  it('> quote → <blockquote>quote</blockquote>');
});

// Phase 2 테스트
describe('Nested formatting', () => {
  it('***bold italic*** → <b><i>text</i></b>');
  it('**bold _italic_ bold** → <b>bold <i>italic</i> bold</b>');
  it('~~strikethrough **bold**~~ → <s>strikethrough <b>bold</b></s>');
});

// Phase 3 테스트
describe('MarkdownV2 output', () => {
  it('escapes all 18 special characters');
  it('does not escape inside code blocks');
  it('does not escape inside URLs');
  it('handles italic/underline ambiguity');
});

// 통합 테스트
describe('E2E: MarkdownV2 send', () => {
  it('sends MarkdownV2 message to Telegram');
  it('falls back to HTML on MarkdownV2 failure');
  it('splits long MarkdownV2 messages correctly');
});
```

---

## 4. 리스크 분석

### 4.1 기술적 리스크

| 리스크 | 영향도 | 발생 확률 | 완화 방안 |
|--------|-------|----------|----------|
| MarkdownV2 이스케이프 누락으로 메시지 전송 실패 | 높음 | 높음 | HTML 모드를 기본값으로 유지, MarkdownV2는 옵트인 |
| 중첩 포맷팅 파싱 오류 | 중간 | 중간 | marked 인라인 토큰 스트림 활용 |
| 기존 HTML 파이프라인 회귀 | 높음 | 낮음 | 기존 24개 테스트 유지 + 추가 테스트 |
| italic/underline 모호성 처리 실패 | 중간 | 중간 | 빈 bold 구분자 자동 삽입 로직 |

### 4.2 호환성 리스크

| 리스크 | 설명 | 완화 방안 |
|--------|------|----------|
| MCP 도구 스키마 변경 | `parseMode` 파라미터 추가 시 기존 클라이언트 영향 | optional 파라미터로 추가, 기본값 'HTML' |
| Telegram API 변경 | 새 엔티티 추가 가능 | 모듈화된 구조로 확장 용이하게 설계 |

---

## 5. 결론 및 권장사항

### 5.1 핵심 결론

1. **현재 프로젝트는 HTML 모드만 지원**하며, MarkdownV2의 underline, strikethrough, spoiler, expandable blockquote, custom emoji를 지원하지 않음
2. **Telegram HTML이 MarkdownV2의 모든 엔티티를 지원**하므로, HTML 파이프라인 확장이 가장 안전하고 효율적
3. **MarkdownV2 네이티브 출력은 선택적 추가 기능**으로 구현하되, 이스케이프 복잡성 때문에 기본값은 HTML 유지 권장

### 5.2 우선순위 권장

| 우선순위 | 항목 | 예상 공수 | 가치 |
|---------|------|----------|------|
| P0 | HTML에 underline, strikethrough 추가 | 2시간 | 높음 |
| P0 | HTML에 spoiler 추가 | 1시간 | 높음 |
| P1 | Blockquote 네이티브 태그로 전환 | 1시간 | 중간 |
| P1 | 인라인 파서를 marked 토큰 기반으로 개선 | 8시간 | 높음 |
| P2 | MarkdownV2 출력 모듈 추가 | 16시간 | 중간 |
| P2 | 메시지 분할기 듀얼 모드 지원 | 4시간 | 중간 |
| P3 | Custom emoji 지원 | 12시간 | 낮음 |
| P3 | Expandable blockquote 지원 | 4시간 | 낮음 |
| P3 | Date/time 엔티티 지원 | 4시간 | 낮음 |

### 5.3 즉시 실행 가능한 Quick Win

Phase 1의 HTML 확장만으로도 현재 미지원 엔티티의 대부분(underline, strikethrough, spoiler, 네이티브 blockquote)을 3-4시간 내에 지원할 수 있다. 이는 기존 코드에 최소한의 변경으로 최대의 기능 개선을 달성하는 경로이다.

---

## 참고 자료

- [Telegram Bot API - Formatting Options](https://core.telegram.org/bots/api#formatting-options)
- [Telegram Bot API - MarkdownV2 Style](https://core.telegram.org/bots/api#markdownv2-style)
- [Telegram Styled Text Entities](https://core.telegram.org/api/entities)
- [marked.js Documentation](https://marked.js.org/)
