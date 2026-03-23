# n8n Telegram 노드 생태계 분석

## 1. n8n 내장 Telegram 노드

**소스**: `packages/nodes-base/nodes/Telegram/Telegram.node.ts`

### 지원 오퍼레이션 (15개)
- Delete Chat Message
- Edit Message Text
- Pin/Unpin Chat Message
- Send Animation / Audio / Document / Video / Sticker
- Send Chat Action (타이핑 인디케이터 등)
- Send Location
- Send Media Group (다중 미디어 일괄 전송)
- **Send Message** -- parse_mode 지원 텍스트 메시징
- **Send Photo** -- 캡션 포함 이미지 전송
- Send and Wait for Response (인터랙티브)

### Reply Markup 지원
Force Reply, Inline Keyboard, Reply Keyboard, Reply Keyboard Remove

### API 호출 방식 (GenericFunctions.ts)
내장 노드는 `this.helpers.request()` (구버전 request-promise 기반 헬퍼) 사용.
URL 구성: `${credentials.baseUrl}/bot${credentials.accessToken}/${endpoint}`

### 크레덴셜
- `telegramApi` 타입 사용
- 필드: `accessToken` (BotFather 토큰, 비밀번호 마스킹), `baseUrl` (기본: `https://api.telegram.org`)
- 테스트 요청: `/getMe` 호출

### 핵심 한계점

1. **MarkdownV2 이스케이프 미지원** -- 특수문자 자동 이스케이프 없음. 사용자가 `_ * [ ] ( ) ~ ` > # + - = | { } . !`를 직접 이스케이프해야 함
2. **Expression 내 이스케이프 충돌** -- `{{ $json.value.replace(/\./g, '\\.') }}` 같은 표현식에서 백슬래시가 n8n expression 구문과 충돌
3. **"Bad Request: can't parse entities" 오류** -- 가장 흔한 에러. 소수점 `.`, 느낌표 `!`, 하이픈 `-` 등 미이스케이프 특수문자 원인
4. **봇당 단일 트리거** -- 테스트와 프로덕션이 동시 수신 불가
5. **속도 제한: 30 메시지/초** -- Telegram API 하드 리밋 (Paid Broadcasts로 1000/초까지 가능)
6. **Markdown→MarkdownV2 변환 없음** -- AI 도구(ChatGPT, Claude)의 표준 Markdown 출력을 자동 변환하는 기능 없음

---

## 2. 커뮤니티 Telegram 노드

### @techflecks/n8n-nodes-telegram-markdown-parser
- **목적**: 표준 Markdown → Telegram MarkdownV2 변환
- **오퍼레이션**: Convert, Escape, Validate
- **변환**: `**bold**` → `*bold*`, `*italic*` → `_italic_`, `~~strike~~` → `~strike~`
- **한계**: 변환기만 제공, 메시지 전송 기능 없음 (별도 Telegram 노드 필요)
- **GitHub**: https://github.com/TechFlecks/n8n-nodes-telegram-markdown-parser

### n8n-nodes-telegram-custom
- **목적**: Reply Markup JSON으로 간단한 메시지 전송
- **npm**: https://www.npmjs.com/package/n8n-nodes-telegram-custom

### @telepilotco/n8n-nodes-telepilot
- **목적**: Telegram Client API(MTProto) 기반 개인 어시스턴트 (Bot API 아님)

### n8n-nodes-telegram-mtproto
- **목적**: MTProto 프로토콜 기반 메시지 수신 트리거 노드

### 생태계 갭 (Gap)
**Markdown→MarkdownV2 변환 + 메시지 전송을 하나의 노드로 결합한 커뮤니티 노드가 없음.**
현재 사용자는 변환기 노드 + 내장 Telegram 노드 2개를 조합하거나, Code 노드에서 이스케이프 처리해야 함.

---

## 3. Telegram Bot API - 메시지 전송

### sendMessage 파라미터
| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `chat_id` | Integer/String | Yes | 대상 채팅 ID 또는 @채널명 |
| `text` | String | Yes | 메시지 텍스트 (1-4096자) |
| `parse_mode` | String | No | `Markdown`, `MarkdownV2`, `HTML` |
| `link_preview_options` | Object | No | 링크 미리보기 옵션 |
| `disable_notification` | Boolean | No | 무음 전송 |
| `protect_content` | Boolean | No | 전달/저장 방지 |
| `message_thread_id` | Integer | No | 포럼 토픽 대상 |
| `reply_parameters` | Object | No | 답장 설정 |
| `reply_markup` | Object | No | 인라인/답장 키보드 |

### sendPhoto 파라미터
| 파라미터 | 타입 | 필수 | 설명 |
|----------|------|------|------|
| `chat_id` | Integer/String | Yes | 대상 채팅 |
| `photo` | InputFile/String | Yes | file_id, HTTP URL, 또는 멀티파트 업로드 |
| `caption` | String | No | 캡션 (0-1024자) |
| `parse_mode` | String | No | `Markdown`, `MarkdownV2`, `HTML` |
| `has_spoiler` | Boolean | No | 스포일러 애니메이션 |

**사진 크기 제한**: 최대 10 MB

### MarkdownV2 포맷팅 구문

| 포맷 | 구문 | 예시 |
|------|------|------|
| 볼드 | `*text*` | `*굵게*` |
| 이탤릭 | `_text_` | `_기울임_` |
| 밑줄 | `__text__` | `__밑줄__` |
| 취소선 | `~text~` | `~취소선~` |
| 스포일러 | `\|\|text\|\|` | `\|\|숨김\|\|` |
| 인라인 코드 | `` `text` `` | `` `코드` `` |
| 코드 블록 | ` ```text``` ` | 프리포맷 |
| 언어 지정 코드 | ` ```python\ncode``` ` | 구문 하이라이팅 |
| 인라인 URL | `[text](url)` | `[구글](https://google.com)` |
| 사용자 멘션 | `[text](tg://user?id=ID)` | `[John](tg://user?id=123)` |
| 인용 | `>text` | `>인용 텍스트` |
| 접기 인용 | `**>text` | 접혀서 표시 |

### 필수 이스케이프 문자 (엔티티 외부)
```
_ * [ ] ( ) ~ ` > # + - = | { } . !
```
`\` 접두사로 이스케이프. 예: `Hello\. World\!`

### 컨텍스트별 이스케이프 규칙
- **`pre`/`code` 엔티티 내부**: `` ` ``와 `\`만 이스케이프
- **인라인 링크 `(...)` 내부**: `)`와 `\`만 이스케이프
- **엔티티 내부**: 엔티티 구분자 이스케이프 불가, 닫고 다시 열어야 함

### 중첩 규칙
- Bold, italic, underline, strikethrough, spoiler는 서로 중첩 가능
- `pre`와 `code`는 다른 엔티티 포함 불가
- Blockquote는 중첩 불가

### 속도 제한
- **기본**: 30 메시지/초 (전체 사용자 대상)
- **Paid Broadcasts**: 최대 1000 메시지/초
- **같은 채팅**: ~1 메시지/초 권장
- **그룹 채팅**: ~20 메시지/분
- **429 Too Many Requests**: `Retry-After` 헤더 값 사용
- **503 Service Unavailable**: 429보다 더 긴 백오프

---

## 4. 참고 URL

- n8n Telegram 노드 문서: https://docs.n8n.io/integrations/builtin/app-nodes/n8n-nodes-base.telegram/
- n8n Telegram 메시지 오퍼레이션: https://docs.n8n.io/integrations/builtin/app-nodes/n8n-nodes-base.telegram/message-operations/
- n8n Telegram 일반 이슈: https://docs.n8n.io/integrations/builtin/app-nodes/n8n-nodes-base.telegram/common-issues/
- Telegram Bot API 공식 문서: https://core.telegram.org/bots/api
- Telegram MarkdownV2 스타일 엔티티: https://core.telegram.org/api/entities
- Telegram Bot FAQ (속도 제한): https://core.telegram.org/bots/faq
- n8n 커뮤니티: MarkdownV2 이스케이프 문제: https://community.n8n.io/t/telegram-node-not-excaping-dot-markdownv2-parsing/113740
- n8n 커뮤니티: Can't Parse Entities 오류: https://community.n8n.io/t/telegram-node-error-bad-request-cant-parse-entities/91106/2
