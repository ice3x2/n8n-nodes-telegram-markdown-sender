# 통합 테스트 가이드

## 목적
n8n 노드가 실제 Telegram Bot API와 정상적으로 연동되는지 E2E 검증

## 사전 준비
1. Telegram Bot Token (BotFather에서 생성)
2. 테스트용 Chat ID (개인 채팅 또는 테스트 그룹)
3. n8n 로컬 인스턴스 (`npm run dev`)

## 시나리오 1: 기본 메시지 전송 (CRITICAL)

**워크플로우**: Manual Trigger → TelegramMarkdownSender

**설정**:
- operation: sendMessage
- chatId: (테스트 Chat ID)
- markdownText: `**Hello** from _n8n_ node!\n\n- Item 1\n- Item 2`
- parseMode: MarkdownV2

**예상 결과**:
- Telegram에 볼드, 이탤릭, 리스트 형식으로 메시지 수신
- 노드 출력: `{ success: true, messageId: <number> }`

## 시나리오 2: HTML 모드 전송

**설정**:
- parseMode: HTML

**예상 결과**:
- `<b>Hello</b> from <i>n8n</i> node!` 형태로 전송
- HTML 태그 정상 렌더링

## 시나리오 3: 대용량 메시지 분할 (HIGH)

**설정**:
- markdownText: 5000자 이상의 긴 마크다운 문서

**예상 결과**:
- 여러 메시지로 분할 전송
- 각 메시지에 페이지 번호 표시 (1/N, 2/N...)
- 노드 출력: `{ isSplit: true, totalChunks: N, messageIds: [...] }`

## 시나리오 4: 사진 + 캡션 전송 (HIGH)

**워크플로우**: Manual Trigger → TelegramMarkdownSender

**설정**:
- operation: sendPhoto
- chatId: (테스트 Chat ID)
- photoSource: url
- photoUrl: (유효한 이미지 URL)
- caption: `**Photo** caption with _markdown_`

**예상 결과**:
- 이미지와 함께 포맷팅된 캡션 수신

## 시나리오 5: 변환만 (전송 없음)

**설정**:
- operation: convertOnly
- markdownText: `# Title\n**bold** and *italic*`
- outputFormat: MarkdownV2

**예상 결과**:
- Telegram API 호출 없음
- 출력: `{ convertedText: "*Title*\n*bold* and _italic_" }`

## 시나리오 6: AI 도구 출력 연동 (MEDIUM)

**워크플로우**: HTTP Request (ChatGPT API) → TelegramMarkdownSender

**설정**:
- markdownText를 이전 노드의 AI 응답에서 expression으로 가져오기: `{{ $json.choices[0].message.content }}`
- chatId도 expression 가능: `{{ $json.chatId }}`

**예상 결과**:
- AI 응답의 Markdown이 정상 변환되어 Telegram에 전송

## 시나리오 7: 에러 처리

### 7a: 잘못된 Chat ID
**설정**: chatId = "invalid"
**예상**: NodeOperationError 발생, n8n UI에 에러 표시

### 7b: 빈 마크다운
**설정**: markdownText = ""
**예상**: 에러 발생 "Markdown content is empty"

### 7c: continueOnFail
**설정**: chatId = "invalid", Settings > Continue on Fail = true
**예상**: 에러 메시지 출력 포함 결과 반환, 워크플로우 계속

## 시나리오 8: Additional Fields

**설정**:
- disableNotification: true
- protectContent: true

**예상 결과**:
- 무음 메시지 수신
- 전달 불가 메시지

## 검증 매트릭스

| 시나리오 | 오퍼레이션 | 우선순위 | 상태 |
|----------|-----------|---------|------|
| 1. 기본 메시지 | sendMessage | CRITICAL | ⬜ |
| 2. HTML 모드 | sendMessage | HIGH | ⬜ |
| 3. 대용량 분할 | sendMessage | HIGH | ⬜ |
| 4. 사진 + 캡션 | sendPhoto | HIGH | ⬜ |
| 5. 변환만 | convertOnly | MEDIUM | ⬜ |
| 6. AI 연동 | sendMessage | MEDIUM | ⬜ |
| 7a. 잘못된 ID | sendMessage | HIGH | ⬜ |
| 7b. 빈 입력 | sendMessage | MEDIUM | ⬜ |
| 7c. continueOnFail | sendMessage | MEDIUM | ⬜ |
| 8. Additional Fields | sendMessage | MEDIUM | ⬜ |
