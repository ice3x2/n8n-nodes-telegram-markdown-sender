# n8n 노드 변환 계획 - Telegram Markdown Sender

## 1. 프로젝트 목표

기존 MCP 서버 기반 Telegram Markdown Sender를 **n8n 커뮤니티 노드**로 피봇.
n8n에서 표준 Markdown을 입력하면 자동으로 Telegram MarkdownV2로 변환하여 전송하는 올인원 노드 제공.

---

## 2. 왜 이 노드가 필요한가? (시장 갭 분석)

### 현재 n8n 생태계의 문제
1. **내장 Telegram 노드**: MarkdownV2 특수문자 자동 이스케이프 없음 → "can't parse entities" 에러 빈발
2. **커뮤니티 변환기 노드**: 변환만 제공, 전송 기능 없음 → 2개 노드 조합 필요
3. **AI 도구 연동 어려움**: ChatGPT/Claude 출력(표준 Markdown)을 Telegram으로 보내려면 수동 변환 필요

### 우리 노드의 차별점
- **올인원**: Markdown → MarkdownV2 변환 + Telegram 전송을 하나의 노드로
- **AI 친화적**: LLM 출력을 그대로 입력 가능
- **안전한 이스케이프**: 컨텍스트별 이스케이프 규칙 자동 적용
- **다양한 전송 모드**: 텍스트, 사진+캡션, 버튼 포함 메시지

---

## 3. 노드 설계

### 패키지 이름
`n8n-nodes-telegram-markdown-sender`

### 노드 구성

#### 3.1 크레덴셜: `TelegramMarkdownSenderApi`
```
credentials/TelegramMarkdownSenderApi.credentials.ts
```
- **Bot Token**: BotFather에서 받은 토큰 (password 마스킹)
- **Base URL**: 기본값 `https://api.telegram.org` (셀프호스팅 지원)
- **테스트**: `/getMe` API 호출로 검증

#### 3.2 메인 노드: `TelegramMarkdownSender`
```
nodes/TelegramMarkdownSender/TelegramMarkdownSender.node.ts
```

### 오퍼레이션 (Operations)

| Operation | 설명 | Telegram API |
|-----------|------|-------------|
| `sendMessage` | 마크다운 텍스트 전송 | `sendMessage` |
| `sendPhoto` | 사진 + 마크다운 캡션 전송 | `sendPhoto` |
| `convertOnly` | 마크다운 변환만 (전송 안함) | - |

### 노드 프로퍼티 (Parameters)

#### 공통 프로퍼티
| 이름 | 타입 | 설명 |
|------|------|------|
| `operation` | options | sendMessage / sendPhoto / convertOnly |
| `chatId` | string | 대상 채팅 ID 또는 @채널명 |
| `markdownText` | string (multiline) | 표준 Markdown 텍스트 입력 |

#### sendMessage 전용
| 이름 | 타입 | 설명 |
|------|------|------|
| `parseMode` | options | MarkdownV2 (기본) / HTML |
| `disableNotification` | boolean | 무음 전송 |
| `protectContent` | boolean | 전달/저장 방지 |
| `disableLinkPreview` | boolean | 링크 미리보기 비활성화 |
| `replyToMessageId` | number | 답장 대상 메시지 ID |

#### sendPhoto 전용
| 이름 | 타입 | 설명 |
|------|------|------|
| `photoSource` | options | URL / Binary Data |
| `photoUrl` | string | 사진 URL (photoSource=URL일 때) |
| `binaryPropertyName` | string | 바이너리 프로퍼티명 (photoSource=Binary일 때) |
| `caption` | string (multiline) | 마크다운 캡션 (0-1024자) |
| `hasSpoiler` | boolean | 스포일러 처리 |

#### convertOnly 전용
| 이름 | 타입 | 설명 |
|------|------|------|
| `outputFormat` | options | MarkdownV2 / HTML |

### Additional Fields (collection)
| 이름 | 타입 | 설명 |
|------|------|------|
| `messageThreadId` | number | 포럼 토픽 ID |
| `replyMarkup` | json | 커스텀 키보드 JSON |

---

## 4. 핵심 변환 로직 (재활용)

기존 MCP 서버의 변환 로직을 재활용할 수 있음:

### 기존 코드에서 가져올 모듈
- `markdownToMarkdownV2.ts` -- Markdown → MarkdownV2 변환 파이프라인
- `escapeUtils.ts` -- MarkdownV2 특수문자 이스케이프 유틸
- `markdownSplitter.ts` -- 4096자 제한 메시지 분할

### 변환 파이프라인 (4단계)
1. **파싱**: 표준 Markdown AST 파싱
2. **변환**: AST → Telegram MarkdownV2 구문 매핑
3. **이스케이프**: 컨텍스트별 특수문자 이스케이프
4. **검증**: 결과 유효성 검사

### 주의 사항
- n8n 노드는 **CommonJS** 모듈 시스템 사용 (기존 ESM → CJS 변환 필요)
- 외부 의존성 최소화 (n8n 검증 가이드라인)
- `n8n-workflow` 외 패키지는 bundled dependency로 포함하거나 직접 구현

---

## 5. 디렉터리 구조

```
n8n-nodes-telegram-markdown-sender/
├── credentials/
│   └── TelegramMarkdownSenderApi.credentials.ts
├── nodes/
│   └── TelegramMarkdownSender/
│       ├── TelegramMarkdownSender.node.ts
│       ├── TelegramMarkdownSender.svg
│       ├── operations/
│       │   ├── sendMessage.ts
│       │   ├── sendPhoto.ts
│       │   └── convertOnly.ts
│       └── utils/
│           ├── markdownToMarkdownV2.ts
│           ├── escapeUtils.ts
│           └── markdownSplitter.ts
├── package.json
├── tsconfig.json
├── eslint.config.mjs
├── .gitignore
├── LICENSE
├── README.md
└── docs/
    └── reserach/
```

---

## 6. 구현 우선순위

### Phase 1: 기본 기능 (MVP)
1. 프로젝트 스캐폴딩 (package.json, tsconfig.json 등)
2. 크레덴셜 구현
3. `sendMessage` 오퍼레이션 (Markdown → MarkdownV2 변환 + 전송)
4. 기본 이스케이프 로직

### Phase 2: 확장 기능
5. `sendPhoto` 오퍼레이션
6. `convertOnly` 오퍼레이션
7. 메시지 분할 (4096자 초과 시)
8. Additional Fields (키보드, 토픽 등)

### Phase 3: 품질 및 배포
9. 에러 핸들링 강화
10. SVG 아이콘 제작
11. README.md 작성
12. npm 배포 + GitHub Actions CI/CD

---

## 7. 기술 결정사항

| 항목 | 결정 | 이유 |
|------|------|------|
| 빌드 스타일 | 프로그래매틱 | 변환 로직이 복잡하여 선언적 스타일 부적합 |
| HTTP 헬퍼 | `this.helpers.httpRequest` | 최신 axios 기반, 공식 권장 |
| 모듈 시스템 | CommonJS | n8n 표준 |
| 외부 의존성 | 최소화 (marked 등 필요 시 번들) | 검증 가이드라인 준수 |
| 파싱 모드 | MarkdownV2 기본 | HTML보다 기능이 풍부, Telegram 권장 |
| 크레덴셜 | 기존 `telegramApi` 미사용, 자체 정의 | 독립적 노드로 동작 보장 |

---

## 8. 경쟁 우위 요약

| 기능 | 내장 Telegram | @techflecks 변환기 | **우리 노드** |
|------|-------------|-------------------|------------|
| 메시지 전송 | O | X | O |
| Markdown 변환 | X | O | O |
| 자동 이스케이프 | X | O | O |
| 올인원 | X | X | **O** |
| AI 출력 직접 입력 | X | △ (2노드 필요) | **O** |
| 사진 전송 | O | X | O |
| 메시지 분할 | X | X | **O** |
