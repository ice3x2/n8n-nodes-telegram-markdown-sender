# n8n TypeScript 인터페이스 레퍼런스

## 1. INodeType (메인 노드 인터페이스)

모든 n8n 노드가 구현해야 하는 핵심 인터페이스. `n8n-workflow`에서 import.

```typescript
interface INodeType {
  description: INodeTypeDescription;
  execute?(this: IExecuteFunctions): Promise<INodeExecutionData[][]>;
  poll?(this: IPollFunctions): Promise<INodeExecutionData[][] | null>;
  trigger?(this: ITriggerFunctions): Promise<ITriggerResponse | undefined>;
  webhook?(this: IWebhookFunctions): Promise<IWebhookResponseData>;
  methods?: {
    loadOptions?: { [key: string]: (this: ILoadOptionsFunctions) => Promise<INodePropertyOptions[]> };
    listSearch?: { [key: string]: (this: ILoadOptionsFunctions, filter?: string, paginationToken?: string) => Promise<INodeListSearchResult> };
    credentialTest?: { [functionName: string]: ICredentialTestFunction };
  };
}
```

---

## 2. INodeTypeDescription (노드 메타데이터/UI 설정)

```typescript
interface INodeTypeDescription extends INodeTypeBaseDescription {
  // 필수 필드
  displayName: string;           // n8n GUI에 표시되는 이름
  name: string;                  // 내부 이름 (camelCase)
  group: string[];               // ['transform'] | ['trigger'] | ['input'] | ['output']
  version: number | number[];    // 노드 버전
  description: string;           // GUI에 표시되는 설명
  defaults: { name?: string; color?: string; };
  inputs: Array<NodeConnectionType | INodeInputConfiguration> | string;
  outputs: Array<NodeConnectionType | INodeOutputConfiguration> | string;
  properties: INodeProperties[];

  // 선택 필드
  icon?: string | { light: string; dark: string };
  subtitle?: string;             // 동적 자막 (예: '={{$parameter["operation"]}}')
  credentials?: INodeCredentialDescription[];
  requestDefaults?: { baseURL: string; headers?: object; url?: string };
  polling?: true;
  webhooks?: IWebhookDescription[];
  usableAsTool?: boolean;        // AI 도구로 사용 가능 여부
}
```

---

## 3. INodeProperties (개별 필드/파라미터 정의)

```typescript
interface INodeProperties {
  displayName: string;         // UI 레이블
  name: string;                // 내부 참조명
  type: NodePropertyTypes;     // 타입 (아래 목록 참조)
  default: NodeParameterValueType;
  description?: string;        // 도움말 텍스트
  hint?: string;
  placeholder?: string;
  required?: boolean;
  noDataExpression?: boolean;  // true면 expression 에디터 비활성화
  typeOptions?: INodePropertyTypeOptions;
  displayOptions?: IDisplayOptions;       // 조건부 표시 규칙
  options?: Array<INodePropertyOptions | INodeProperties | INodePropertyCollection>;
  routing?: INodePropertyRouting;         // 선언적 스타일용
}
```

### 사용 가능한 type 값

| Type | UI 요소 | 설명 |
|------|---------|------|
| `string` | 텍스트 입력 | 기본 텍스트 필드 |
| `number` | 숫자 입력 | 숫자 값 |
| `boolean` | 토글 | true/false 스위치 |
| `options` | 드롭다운 | 단일 선택 |
| `multiOptions` | 다중 선택 | 여러 값 선택 |
| `collection` | 선택 필드 그룹 | "Additional Fields" 패턴 |
| `fixedCollection` | 고정 필드 그룹 | 관련 필드 묶음 |
| `color` | 색상 선택기 | |
| `dateTime` | 날짜 선택기 | |
| `json` | JSON 에디터 | |
| `notice` | 정보 텍스트 | 표시 전용 (입력 아님) |
| `resourceLocator` | 리소스 찾기 | 외부 리소스 검색 |

### displayOptions (조건부 필드 표시)

```typescript
{
  displayName: 'Email',
  name: 'email',
  type: 'string',
  default: '',
  displayOptions: {
    show: {
      resource: ['contact'],
      operation: ['create', 'update'],
    },
    hide: {
      operation: ['delete'],
    },
  },
}
```

### collection (선택적 필드 그룹)

```typescript
{
  displayName: 'Additional Fields',
  name: 'additionalFields',
  type: 'collection',
  placeholder: 'Add Field',
  default: {},
  options: [
    {
      displayName: 'Type',
      name: 'type',
      type: 'options',
      options: [
        { name: 'Automated', value: 'automated' },
        { name: 'Past', value: 'past' },
      ],
      default: '',
    },
    {
      displayName: 'Limit',
      name: 'limit',
      type: 'number',
      default: 10,
    },
  ],
}
```

---

## 4. INodeExecutionData (노드 간 데이터 형식)

```typescript
interface INodeExecutionData {
  json: IDataObject;                         // 메인 JSON 데이터
  binary?: IBinaryKeyData;                   // 바이너리 파일 데이터
  error?: NodeApiError | NodeOperationError;
  pairedItem?: IPairedItemData | IPairedItemData[] | number;  // 입출력 연결
}

interface IDataObject {
  [key: string]: GenericValue | IDataObject | GenericValue[] | IDataObject[];
}
```

---

## 5. execute() 메서드 - 실행 모델

```typescript
async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
  const items = this.getInputData();
  const returnData: INodeExecutionData[] = [];

  for (let i = 0; i < items.length; i++) {
    try {
      const myParam = this.getNodeParameter('myParam', i) as string;
      returnData.push({
        json: { result: 'processed', myParam },
        pairedItem: { item: i },  // 필수: 출력→입력 아이템 연결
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
```

---

## 6. IExecuteFunctions - 사용 가능한 메서드

### 입력 데이터
```typescript
const items = this.getInputData();
// 반환: INodeExecutionData[] -- 이전 노드의 모든 아이템
```

### 파라미터 값 가져오기
```typescript
const value = this.getNodeParameter('paramName', itemIndex) as string;
const value = this.getNodeParameter('paramName', itemIndex, 'defaultValue') as string;
const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
```

### 크레덴셜 접근
```typescript
const credentials = await this.getCredentials('myApiCredentialName') as IDataObject;
// credentials.apiKey, credentials.token 등
```

### HTTP 요청

**방법 1 - `this.helpers.httpRequest` (수동 인증):**
```typescript
const response = await this.helpers.httpRequest({
  method: 'GET',
  url: 'https://api.example.com/data',
  headers: {
    Authorization: `Bearer ${credentials.apiKey}`,
  },
  qs: { param1: 'value1' },
  json: true,
});
```

**방법 2 - `this.helpers.httpRequestWithAuthentication` (자동 인증):**
```typescript
const response = await this.helpers.httpRequestWithAuthentication.call(
  this,
  'myApiCredentialName',
  {
    method: 'POST',
    url: 'https://api.example.com/data',
    body: { key: 'value' },
    json: true,
  }
);
```

### 출력 데이터 반환
```typescript
// 간단한 반환
return [this.helpers.returnJsonArray(responseData)];

// 메타데이터 포함 (아이템 연결 유지)
const executionData = this.helpers.constructExecutionMetaData(
  this.helpers.returnJsonArray(responseData as IDataObject),
  { itemData: { item: i } },
);
returnData.push(...executionData);
```

---

## 7. IHttpRequestOptions (HTTP 요청 설정)

```typescript
interface IHttpRequestOptions {
  url: string;
  baseURL?: string;
  headers?: IDataObject;
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';
  body?: FormData | GenericValue | GenericValue[] | Buffer | URLSearchParams;
  qs?: IDataObject;               // 쿼리 스트링 파라미터
  json?: boolean;                  // JSON으로 응답 파싱
  encoding?: 'arraybuffer' | 'blob' | 'document' | 'json' | 'text' | 'stream';
  timeout?: number;
  returnFullResponse?: boolean;
  ignoreHttpStatusErrors?: boolean;
}
```

---

## 8. ICredentialType (크레덴셜 정의)

```typescript
interface ICredentialType {
  name: string;                    // 내부 이름 (예: 'myServiceApi')
  displayName: string;             // 표시 이름
  icon?: string;
  properties: INodeProperties[];   // 크레덴셜 필드
  documentationUrl?: string;
  authenticate?: IAuthenticate;    // 요청에 인증 주입 방법
  test?: ICredentialTestRequest;   // 검증 요청
}
```

### 크레덴셜 예제

```typescript
import {
  IAuthenticateGeneric,
  ICredentialTestRequest,
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

export class TelegramBotApi implements ICredentialType {
  name = 'telegramBotApi';
  displayName = 'Telegram Bot API';
  properties: INodeProperties[] = [
    {
      displayName: 'Bot Token',
      name: 'botToken',
      type: 'string',
      typeOptions: { password: true },
      default: '',
    },
  ];
  authenticate: IAuthenticateGeneric = {
    type: 'generic',
    properties: {
      qs: {
        // Telegram Bot API는 URL 경로에 토큰 포함
      },
    },
  };
  test: ICredentialTestRequest = {
    request: {
      baseURL: '=https://api.telegram.org/bot{{$credentials.botToken}}',
      url: '/getMe',
    },
  };
}
```

### 인증 주입 위치

```typescript
// 헤더 인증
authenticate: {
  type: 'generic',
  properties: {
    headers: { Authorization: '=Bearer {{$credentials.apiKey}}' },
  },
};

// 쿼리 스트링 인증
authenticate: {
  type: 'generic',
  properties: {
    qs: { api_key: '={{$credentials.apiKey}}' },
  },
};
```

---

## 9. 버전화된 노드

```typescript
import { INodeTypeBaseDescription, IVersionedNodeType, VersionedNodeType } from 'n8n-workflow';

export class MyNode extends VersionedNodeType {
  constructor() {
    const baseDescription: INodeTypeBaseDescription = {
      displayName: 'My Service',
      name: 'myService',
      icon: 'file:myservice.svg',
      group: ['transform'],
      description: 'Interact with My Service API',
      defaultVersion: 2,
    };
    const nodeVersions: IVersionedNodeType['nodeVersions'] = {
      1: new MyNodeV1(baseDescription),
      2: new MyNodeV2(baseDescription),
    };
    super(nodeVersions, baseDescription);
  }
}
```

---

## 10. 바이너리 데이터 헬퍼

```typescript
// 바이너리 데이터를 Buffer로 가져오기
const buffer = await this.helpers.getBinaryDataBuffer(itemIndex, 'data');

// 바이너리 데이터 준비
const binaryData = await this.helpers.prepareBinaryData(buffer, 'filename.png', 'image/png');

// 바이너리를 문자열로
const str = await this.helpers.binaryToString(data);
```
