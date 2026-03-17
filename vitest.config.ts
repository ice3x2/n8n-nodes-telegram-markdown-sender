import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Node.js 환경에서 테스트 실행
    environment: 'node',

    // 전역 API 사용하지 않고 명시적 import 사용
    globals: false,

    // 테스트 파일 패턴
    include: [
      'tests/unit/**/*.test.ts',
      'tests/e2e/**/*.e2e.ts'
    ],
    exclude: ['node_modules', 'dist', 'scripts'],

    // 타임아웃 설정
    testTimeout: 10000,
    hookTimeout: 10000,

    // 커버리지 설정
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      reportsDirectory: './coverage',
      include: ['src/**/*.ts'],
      exclude: [
        'src/index.ts',
        'src/types/**/*.ts'
      ],
      // 커버리지 임계값 (점진적 개선)
      // 핵심 모듈(markdownToTelegram, sendTelegramText, markdownSplitter)은 90%+ 달성
      thresholds: {
        statements: 24,
        branches: 60,
        functions: 24,
        lines: 24
      }
    },

    // 스냅샷 형식
    snapshotFormat: {
      printBasicPrototype: false
    }
  }
});
