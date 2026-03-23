# n8n 커뮤니티 노드 개발 가이드

## 1. 프로젝트 셋업

### 사전 요구사항
- Node.js v22 이상
- npm 패키지 매니저
- Git
- TypeScript v5.x

### 시작 방법
- **공식 스타터 템플릿**: https://github.com/n8n-io/n8n-nodes-starter
- **CLI 스캐폴드**: `npm create @n8n/node` (`@n8n/node-cli` 사용)

### 디렉터리 구조

```
n8n-nodes-<your-name>/
├── .github/workflows/       # CI/CD 자동화
├── credentials/              # 인증 구현
│   └── MyApi.credentials.ts
├── nodes/                    # 노드 구현
│   └── MyNode/
│       ├── MyNode.node.ts
│       └── mynode.svg        # 노드 아이콘
├── package.json
├── tsconfig.json
└── eslint.config.mjs
```

---

## 2. package.json 설정

```json
{
    "name": "n8n-nodes-<your-name>",
    "version": "0.1.0",
    "description": "",
    "license": "MIT",
    "keywords": [
        "n8n-community-node-package"
    ],
    "author": {
        "name": "",
        "email": ""
    },
    "repository": {
        "type": "git",
        "url": "https://github.com/<user>/n8n-nodes-<name>.git"
    },
    "scripts": {
        "build": "n8n-node build",
        "build:watch": "tsc --watch",
        "dev": "n8n-node dev",
        "lint": "n8n-node lint",
        "lint:fix": "n8n-node lint --fix",
        "release": "n8n-node release",
        "prepublishOnly": "n8n-node prerelease"
    },
    "files": [
        "dist"
    ],
    "n8n": {
        "n8nNodesApiVersion": 1,
        "strict": true,
        "credentials": [
            "dist/credentials/MyApi.credentials.js"
        ],
        "nodes": [
            "dist/nodes/MyNode/MyNode.node.js"
        ]
    },
    "devDependencies": {
        "@n8n/node-cli": "*",
        "eslint": "9.32.0",
        "prettier": "3.6.2",
        "release-it": "^19.0.4",
        "typescript": "5.9.2"
    },
    "peerDependencies": {
        "n8n-workflow": "*"
    }
}
```

### 핵심 규칙
- **패키지명**: 반드시 `n8n-nodes-`로 시작 (또는 `@<scope>/n8n-nodes-*`)
- **keywords**: `"n8n-community-node-package"` 필수 포함
- **n8n 속성**: 컴파일된 `.js` 파일 경로 명시 (dist/ 내)
- **n8nNodesApiVersion**: `1`로 설정
- **peerDependencies**: `n8n-workflow`은 peer dependency (번들링 안 함)
- **files**: `"dist"`만 포함하여 컴파일 출력만 배포

---

## 3. tsconfig.json

```json
{
    "compilerOptions": {
        "strict": true,
        "module": "commonjs",
        "moduleResolution": "node",
        "target": "es2019",
        "lib": ["es2019", "es2020", "es2022.error"],
        "removeComments": true,
        "useUnknownInCatchVariables": false,
        "forceConsistentCasingInFileNames": true,
        "noImplicitAny": true,
        "noImplicitReturns": true,
        "noUnusedLocals": true,
        "strictNullChecks": true,
        "preserveConstEnums": true,
        "esModuleInterop": true,
        "resolveJsonModule": true,
        "incremental": true,
        "declaration": true,
        "sourceMap": true,
        "skipLibCheck": true,
        "outDir": "./dist/"
    },
    "include": ["credentials/**/*", "nodes/**/*", "nodes/**/*.json", "package.json"]
}
```

핵심 사항:
- 모듈 시스템은 **CommonJS** (ESM 아님)
- 타겟은 **ES2019**
- 출력은 `./dist/` 디렉터리
- `declaration: true`로 `.d.ts` 파일 생성

---

## 4. 노드 개발 스타일 - 2가지

### 4a. 선언적 스타일 (Declarative Style)

HTTP API 통합에 권장. `execute()` 메서드 불필요. 라우팅을 description 객체에 정의.

```typescript
import { INodeType, INodeTypeDescription } from 'n8n-workflow';

export class FriendGrid implements INodeType {
    description: INodeTypeDescription = {
        displayName: 'FriendGrid',
        name: 'friendGrid',
        icon: 'file:friendGrid.svg',
        group: ['transform'],
        version: 1,
        subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
        description: 'Interact with FriendGrid API',
        defaults: { name: 'FriendGrid' },
        inputs: ['main'],
        outputs: ['main'],
        credentials: [
            { name: 'friendGridApi', required: true },
        ],
        requestDefaults: {
            baseURL: 'https://api.sendgrid.com/v3/marketing',
        },
        properties: [
            {
                displayName: 'Operation',
                name: 'operation',
                type: 'options',
                options: [
                    {
                        name: 'Create',
                        value: 'create',
                        routing: {
                            request: {
                                method: 'POST',
                                url: '/contacts',
                            },
                        },
                    },
                ],
                default: 'create',
            },
        ],
    };
    // execute() 메서드 불필요!
}
```

### 4b. 프로그래매틱 스타일 (Programmatic Style)

복잡한 로직, 데이터 변환, 비-HTTP 통합에 사용. `execute()` 메서드 구현 필요.

```typescript
import {
    IExecuteFunctions,
    INodeExecutionData,
    INodeType,
    INodeTypeDescription,
    IDataObject,
} from 'n8n-workflow';

export class MyNode implements INodeType {
    description: INodeTypeDescription = {
        displayName: 'My Node',
        name: 'myNode',
        icon: 'file:mynode.svg',
        group: ['transform'],
        version: 1,
        description: 'My custom node',
        defaults: { name: 'My Node' },
        inputs: ['main'],
        outputs: ['main'],
        credentials: [
            { name: 'myApi', required: true },
        ],
        properties: [
            {
                displayName: 'Email',
                name: 'email',
                type: 'string',
                default: '',
                required: true,
            },
        ],
    };

    async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
        const items = this.getInputData();
        const returnData: INodeExecutionData[] = [];
        const credentials = await this.getCredentials('myApi') as IDataObject;

        for (let i = 0; i < items.length; i++) {
            try {
                const email = this.getNodeParameter('email', i) as string;
                const response = await this.helpers.httpRequest({
                    method: 'POST',
                    url: 'https://api.example.com/contacts',
                    headers: {
                        Authorization: `Bearer ${credentials.apiKey}`,
                    },
                    body: { email },
                    json: true,
                });
                returnData.push({
                    json: response as IDataObject,
                    pairedItem: { item: i },
                });
            } catch (error) {
                if (this.continueOnFail()) {
                    returnData.push({
                        json: { error: error.message },
                        pairedItem: { item: i },
                    });
                    continue;
                }
                throw error;
            }
        }
        return [returnData];
    }
}
```

---

## 5. 노드 타입

| 타입 | 인터페이스 | 핵심 메서드 | 용도 |
|------|-----------|------------|------|
| Regular node | `INodeType` | `execute()` | 데이터 처리, API 호출 |
| Trigger node | `INodeType` | `trigger()` | 이벤트로 워크플로우 시작 |
| Polling trigger | `INodeType` | `poll()` + `polling: true` | 주기적 데이터 확인 |
| Webhook trigger | `INodeType` | `webhook()` + `webhookMethods` | 외부 HTTP 호출 수신 |

---

## 6. 개발 및 배포 스크립트

| 명령어 | 설명 |
|--------|------|
| `npm run dev` | 핫리로드로 n8n 실행 |
| `npm run build` | TypeScript → dist/ 컴파일 |
| `npm run build:watch` | 변경 시 자동 재빌드 |
| `npm run lint` | 코드 품질 검증 |
| `npm run release` | 릴리즈 생성 (release-it) |

---

## 7. npm 배포

### 배포 단계
1. 빌드: `npm run build`
2. 린트: `npm run lint`
3. 릴리즈: `npm run release`
4. 배포: `npm publish`

### GitHub Actions 워크플로우 (Provenance 포함)

```yaml
name: NPM Publish
on:
  push:
    tags:
      - 'v*'
jobs:
  publish:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          registry-url: https://registry.npmjs.org/
      - run: npm ci
      - run: npm run build
      - run: npm run lint
      - run: npm publish --provenance --access public
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

---

## 8. 참고 URL

- 공식 노드 생성 가이드: https://docs.n8n.io/integrations/creating-nodes/overview/
- 커뮤니티 노드 빌드: https://docs.n8n.io/integrations/community-nodes/build-community-nodes/
- 선언적 스타일 튜토리얼: https://docs.n8n.io/integrations/creating-nodes/build/declarative-style-node/
- 프로그래매틱 스타일 튜토리얼: https://docs.n8n.io/integrations/creating-nodes/build/programmatic-style-node/
- UI 요소 레퍼런스: https://docs.n8n.io/integrations/creating-nodes/build/reference/ui-elements/
- HTTP 헬퍼: https://docs.n8n.io/integrations/creating-nodes/build/reference/http-helpers/
- 크레덴셜 파일 레퍼런스: https://docs.n8n.io/integrations/creating-nodes/build/reference/credentials-files/
- n8n-nodes-starter: https://github.com/n8n-io/n8n-nodes-starter
- 검증 가이드라인: https://docs.n8n.io/integrations/creating-nodes/build/reference/verification-guidelines/
