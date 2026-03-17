# 통합 테스트 가이드

## 테스트 환경

- **프레임워크**: vitest (devDependencies에 추가 필요)
- **설정 파일**: `vitest.config.ts` (기존)
- **테스트 위치**: `tests/unit/`, `tests/e2e/`

## 사전 준비

```bash
# vitest가 devDependencies에 없으면 추가
npm install -D vitest @vitest/coverage-v8

# 빌드 확인
npm run build

# 단위 테스트 실행
npx vitest run

# 커버리지 포함 실행
npx vitest run --coverage
```

---

## 테스트 파일 구조

```
tests/
├── unit/
│   ├── markdownToTelegram.test.ts      ← 기존 (확장)
│   ├── markdownSplitter.test.ts        ← 기존 (확장)
│   ├── sendTelegramText.test.ts        ← 기존 유지
│   ├── escapeUtils.test.ts             ← ★ 신규 (Phase 1)
│   ├── markdownToMarkdownV2.test.ts    ← ★ 신규 (Phase 3)
│   └── markdownConverter.test.ts       ← ★ 신규 (Phase 3)
└── e2e/
    ├── sendMarkdown.e2e.ts             ← 기존
    └── sendMarkdownV2.e2e.ts           ← ★ 신규 (Phase 4)
```

**⚠️ 테스트 중복 금지 규칙**:
- 같은 입력에 대해 HTML/MarkdownV2 두 모드를 테스트할 때는 `describe.each` 또는 `it.each` 사용
- 이스케이프 테스트는 `escapeUtils.test.ts`에만 작성 (다른 테스트에서 이스케이프 로직을 중복 검증하지 않음)
- 기존 `markdownToTelegram.test.ts`의 테스트는 삭제하지 않고 확장만 함

---

## Phase별 테스트 체크리스트

### Phase 1 테스트

**파일: `tests/unit/escapeUtils.test.ts` (신규)**

| TC ID | 테스트 내용 | 함수 |
|-------|-----------|------|
| ESC-01 | HTML 특수문자 5개 이스케이프 | `escapeHTML()` |
| ESC-02 | & 이중 이스케이프 방지 | `escapeHTML()` |
| ESC-03 | MarkdownV2 특수문자 18개 이스케이프 | `escapeMarkdownV2()` |
| ESC-04 | 코드 내부: `` ` ``과 `\`만 이스케이프 | `escapeMarkdownV2InCode()` |
| ESC-05 | URL 내부: `)`과 `\`만 이스케이프 | `escapeMarkdownV2InUrl()` |
| ESC-06 | 빈 문자열 입력 | 모든 함수 |
| ESC-07 | 이스케이프 불필요 문자열 | 모든 함수 |

**파일: `tests/unit/markdownToTelegram.test.ts` (확장)**

| TC ID | 테스트 내용 | 기존/신규 |
|-------|-----------|----------|
| HTML-기존 24개 | 모두 통과 확인 | 기존 유지 |
| HTML-25 | `__underline__` → `<u>` | 신규 |
| HTML-26 | `~~strikethrough~~` → `<s>` | 신규 |
| HTML-27 | `\|\|spoiler\|\|` → `<tg-spoiler>` | 신규 |
| HTML-28 | Underline 내 HTML 이스케이프 | 신규 |
| HTML-29 | Strikethrough 내 HTML 이스케이프 | 신규 |
| HTML-30 | Spoiler 내 HTML 이스케이프 | 신규 |
| HTML-31 | Blockquote → `<blockquote>` | 기존 수정 |
| HTML-32 | 복합 인라인: bold+underline+strike+spoiler | 신규 |
| HTML-33 | 단일 `_`는 underline 아님 확인 | 신규 |
| HTML-34 | 단일 `~`는 strikethrough 아님 확인 | 신규 |

### Phase 2 테스트

**파일: `tests/unit/markdownToTelegram.test.ts` (확장)**

| TC ID | 테스트 내용 |
|-------|-----------|
| HTML-35 | `***bold italic***` → `<b><i>` 중첩 |
| HTML-36 | `**bold _italic_ bold**` → 내부 italic 중첩 |
| HTML-37 | `` `**not bold**` `` → 코드 내부 포맷팅 무시 |
| HTML-38 | `[**bold**](url)` → 링크 내부 bold |
| HTML-39 | `****` (빈 bold) → 빈 태그 미생성 |
| HTML-40 | `**bold ~~strike~~**` → bold 내부 strikethrough |

### Phase 3 테스트

**파일: `tests/unit/markdownToMarkdownV2.test.ts` (신규)**

| TC ID | 테스트 내용 |
|-------|-----------|
| V2-01 | `**bold**` → `*bold*` |
| V2-02 | `*italic*` → `_italic_` |
| V2-03 | `~~strike~~` → `~strike~` |
| V2-04 | 18개 특수문자 이스케이프 |
| V2-05 | 코드 블록 내부 이스케이프 규칙 |
| V2-06 | URL 내부 이스케이프 규칙 |
| V2-07 | 인라인 코드 이스케이프 |
| V2-08 | 빈 입력 → 에러 |
| V2-09 | 복합 마크다운 변환 |
| V2-10 | Heading → bold로 변환 |
| V2-11 | Blockquote → `>` 접두사 |

**파일: `tests/unit/markdownConverter.test.ts` (신규)**

| TC ID | 테스트 내용 |
|-------|-----------|
| CONV-01 | 기본값 HTML 모드 확인 |
| CONV-02 | HTML 모드 = markdownToTelegramHTML() 결과와 동일 |
| CONV-03 | MarkdownV2 모드 = markdownToTelegramV2() 결과와 동일 |
| CONV-04 | 파라미터화 테스트: 동일 입력, 두 모드 출력 비교 |

### Phase 4 테스트

**파일: `tests/unit/markdownSplitter.test.ts` (확장)**

| TC ID | 테스트 내용 | 기존/신규 |
|-------|-----------|----------|
| SPLIT-기존 | 모두 통과 확인 | 기존 유지 |
| SPLIT-N1 | parseMode 미지정 시 기존과 동일 | 신규 |
| SPLIT-N2 | parseMode='MarkdownV2'로 분할 | 신규 |
| SPLIT-N3 | MarkdownV2 크기 기준으로 임계값 적용 | 신규 |

**파일: `tests/e2e/sendMarkdownV2.e2e.ts` (신규, 선택)**

| TC ID | 테스트 내용 | 조건 |
|-------|-----------|------|
| E2E-V2-01 | MarkdownV2로 실제 전송 | 환경변수 필요 |
| E2E-V2-02 | 긴 MarkdownV2 메시지 분할 전송 | 환경변수 필요 |

---

## 회귀 테스트 전략

### 전체 회귀 테스트 실행

각 Phase 완료 시:

```bash
# 1. 빌드 성공 확인
npm run build

# 2. 전체 단위 테스트 실행
npx vitest run

# 3. 커버리지 확인 (핵심 모듈 80%+)
npx vitest run --coverage

# 4. 린트 확인
npm run lint
```

### 회귀 체크리스트 (모든 Phase 공통)

- [ ] `npm run build` 성공
- [ ] 기존 24개 단위 테스트 전체 통과
- [ ] 기존 markdownSplitter 테스트 전체 통과
- [ ] `send_telegram_text` 도구 동작 변경 없음
- [ ] `send_telegram_with_buttons` 도구 동작 변경 없음
- [ ] `send_telegram_photo` 도구 동작 변경 없음

---

## 커버리지 목표

| 모듈 | 현재 목표 | Phase 4 후 목표 |
|------|----------|---------------|
| `markdownToTelegram.ts` | 90%+ | 90%+ (유지) |
| `escapeUtils.ts` | - (신규) | 95%+ |
| `markdownToMarkdownV2.ts` | - (신규) | 85%+ |
| `markdownConverter.ts` | - (신규) | 100% (분기만) |
| `markdownSplitter.ts` | 85%+ | 85%+ (유지) |
| `sendTelegramMarkdown.ts` | 70%+ | 75%+ |

---

## 요구사항 추적 매트릭스

| 요구사항 | Phase | 구현 | 테스트 | 상태 |
|---------|-------|------|-------|------|
| Underline 지원 | 1 | markdownToTelegram.ts | HTML-25, HTML-28 | 미착수 |
| Strikethrough 지원 | 1 | markdownToTelegram.ts | HTML-26, HTML-29 | 미착수 |
| Spoiler 지원 | 1 | markdownToTelegram.ts | HTML-27, HTML-30 | 미착수 |
| 네이티브 Blockquote | 1 | markdownToTelegram.ts | HTML-31 | 미착수 |
| escapeHTML 공용화 | 1 | escapeUtils.ts | ESC-01~07 | 미착수 |
| 중첩 포맷팅 지원 | 2 | markdownToTelegram.ts | HTML-35~40 | 미착수 |
| MarkdownV2 출력 | 3 | markdownToMarkdownV2.ts | V2-01~11 | 미착수 |
| 듀얼 모드 라우터 | 3 | markdownConverter.ts | CONV-01~04 | 미착수 |
| MCP parseMode 파라미터 | 4 | server.ts | TC-4-1~5 | 미착수 |
| 분할기 듀얼 모드 | 4 | markdownSplitter.ts | SPLIT-N1~3 | 미착수 |
