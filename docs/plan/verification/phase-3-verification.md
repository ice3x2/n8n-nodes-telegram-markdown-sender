# Phase 3 검증: n8n 노드 구현

## 완료 체크리스트
- [ ] TelegramMarkdownSenderApi.credentials.ts 구현
- [ ] TelegramMarkdownSender.node.ts — description 정의
- [ ] TelegramMarkdownSender.node.ts — execute() 구현
- [ ] sendMessage 오퍼레이션 동작
- [ ] sendPhoto 오퍼레이션 동작
- [ ] convertOnly 오퍼레이션 동작
- [ ] additionalFields 지원
- [ ] 노드 아이콘 SVG 생성
- [ ] package.json n8n 섹션 최종 업데이트
- [ ] `npm run build` 성공

## 테스트 결과
| TC | 설명 | 상태 | 비고 |
|----|------|------|------|
| TC-3.1 | 크레덴셜 검증 성공 | ⬜ | |
| TC-3.2 | 크레덴셜 검증 실패 | ⬜ | |
| TC-3.3 | sendMessage 기본 | ⬜ | |
| TC-3.4 | sendMessage 대용량 분할 | ⬜ | |
| TC-3.5 | sendMessage HTML 모드 | ⬜ | |
| TC-3.6 | sendPhoto URL | ⬜ | |
| TC-3.7 | convertOnly | ⬜ | |
| TC-3.8 | chatId expression | ⬜ | |
| TC-3.9 | continueOnFail | ⬜ | |
| TC-3.10 | additionalFields | ⬜ | |

## 품질 평가
| 기준 | 등급 | 비고 |
|------|------|------|
| Plan-Code 정합성 | ⬜ | |
| 에러 처리 | ⬜ | continueOnFail, NodeOperationError |
| n8n 표준 준수 | ⬜ | pairedItem, INodeExecutionData |
| 코어 로직 재활용 | ⬜ | convertMarkdown 직접 호출 |

## 승인
- [ ] Phase 3 완료 확인
- [ ] Phase 4 진행 가능
