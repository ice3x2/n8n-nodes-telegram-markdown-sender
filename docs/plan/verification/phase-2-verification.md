# Phase 2 검증: 코어 로직 마이그레이션

## 완료 체크리스트
- [ ] escapeUtils.ts 배치 완료
- [ ] markdownToTelegram.ts 마이그레이션 (import 경로 수정)
- [ ] markdownToMarkdownV2.ts 마이그레이션 (import 경로 수정)
- [ ] markdownConverter.ts 마이그레이션 (import 경로 수정)
- [ ] markdownSplitter.ts 마이그레이션 (import 경로 수정, axios 제거)
- [ ] ESM→CJS 변환 (.js 확장자 제거)
- [ ] MCP 의존성 완전 제거
- [ ] `npm run build` 성공

## 테스트 결과
| TC | 설명 | 상태 | 비고 |
|----|------|------|------|
| TC-2.1 | HTML 변환 | ⬜ | |
| TC-2.2 | MarkdownV2 변환 | ⬜ | |
| TC-2.3 | 메시지 분할 | ⬜ | |
| TC-2.4 | 빌드 성공 | ⬜ | |

## 품질 평가
| 기준 | 등급 | 비고 |
|------|------|------|
| Plan-Code 정합성 | ⬜ | |
| 외부 의존성 최소화 | ⬜ | marked만 유지 |
| MCP 의존성 제거 | ⬜ | axios, logger 완전 제거 |

## 승인
- [ ] Phase 2 완료 확인
- [ ] Phase 3 진행 가능
