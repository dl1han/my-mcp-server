# TypeScript MCP Server 보일러플레이트

Next.js App Router와 `mcp-handler`로 Streamable HTTP MCP 서버를 만들고 Vercel에 배포할 수 있는 보일러플레이트입니다. 클라이언트는 `/api/mcp`로 연결합니다.

## 📁 프로젝트 구조

```
typescript-mcp-server-boilerplate/
├── app/
│   ├── api/mcp/route.ts  # Streamable HTTP MCP 엔드포인트
│   ├── layout.tsx
│   └── page.tsx
├── src/
│   ├── index.ts          # 도구, 프롬프트, 리소스 등록
│   ├── cloudflare-credentials.ts  # 요청 헤더의 Cloudflare 자격 증명
│   ├── prompts.ts
│   └── resources.ts
├── package.json
├── tsconfig.json
└── README.md
```

## 🚀 시작하기

### 1. 의존성 설치

```bash
pnpm install
```

### 2. 서버 이름 설정

`app/api/mcp/route.ts`의 `serverInfo`를 수정하세요.

```typescript
const mcpHandler = createMcpHandler(
    (server) => {
        registerMcpServer(server)
    },
    {
        serverInfo: {
            name: 'typescript-mcp-server',
            version: '1.0.0'
        }
    }
)
```

> 💡 **팁**: 계산기, 인사, 좌표, 날씨, 이미지 생성 도구와 목업 리소스, 코드 리뷰 프롬프트가 예시로 들어 있습니다.

### 3. 로컬 실행

```bash
pnpm dev
```

개발 서버는 `http://localhost:3000`에서 뜨고, MCP 엔드포인트는 `http://localhost:3000/api/mcp`입니다.

### 4. 프로덕션 빌드

```bash
pnpm build
pnpm start
```

Vercel에 배포하면 엔드포인트는 `https://<project>.vercel.app/api/mcp`입니다.

## 🛠️ 개발 가이드

### MCP 도구(Tool) 추가하기

MCP 서버에 새로운 도구를 추가하려면 `server.tool()` 메서드에 **Zod 스키마를 직접** 정의하여 등록합니다:

```typescript
import { z } from 'zod'

// 계산기 도구 추가
server.tool(
    'calculator',
    {
        operation: z
            .enum(['add', 'subtract', 'multiply', 'divide'])
            .describe('수행할 연산 (add, subtract, multiply, divide)'),
        a: z.number().describe('첫 번째 숫자'),
        b: z.number().describe('두 번째 숫자')
    },
    async ({ operation, a, b }) => {
        // 연산 수행
        let result: number
        switch (operation) {
            case 'add':
                result = a + b
                break
            case 'subtract':
                result = a - b
                break
            case 'multiply':
                result = a * b
                break
            case 'divide':
                if (b === 0) throw new Error('0으로 나눌 수 없습니다')
                result = a / b
                break
            default:
                throw new Error('지원하지 않는 연산입니다')
        }

        const operationSymbols = {
            add: '+',
            subtract: '-',
            multiply: '×',
            divide: '÷'
        } as const

        const operationSymbol =
            operationSymbols[operation as keyof typeof operationSymbols]

        return {
            content: [
                {
                    type: 'text',
                    text: `${a} ${operationSymbol} ${b} = ${result}`
                }
            ]
        }
    }
)
```

#### 더 복잡한 도구 예시

```typescript
// 날씨 정보 조회 도구
server.tool(
    'get_weather',
    {
        city: z.string().describe('날씨를 조회할 도시명'),
        unit: z
            .enum(['celsius', 'fahrenheit'])
            .optional()
            .default('celsius')
            .describe('온도 단위 (기본값: celsius)')
    },
    async ({ city, unit }) => {
        try {
            // 실제 날씨 API 호출 로직 (예시)
            const weatherData = await fetchWeatherData(city, unit)

            return {
                content: [
                    {
                        type: 'text',
                        text: `${city}의 현재 날씨:
온도: ${weatherData.temperature}°${unit === 'celsius' ? 'C' : 'F'}
날씨: ${weatherData.condition}
습도: ${weatherData.humidity}%
풍속: ${weatherData.windSpeed}km/h`
                    }
                ]
            }
        } catch (error) {
            throw new Error(
                `날씨 정보를 가져올 수 없습니다: ${(error as Error).message}`
            )
        }
    }
)

// 도우미 함수
async function fetchWeatherData(city: string, unit: string) {
    // 실제 날씨 API 호출 구현
    // 여기서는 예시 데이터 반환
    return {
        temperature: unit === 'celsius' ? 22 : 72,
        condition: '맑음',
        humidity: 65,
        windSpeed: 12
    }
}
```

### 리소스 추가하기

MCP 서버에 리소스를 추가하여 외부 데이터나 파일에 대한 접근을 제공할 수 있습니다:

```typescript
// 리소스 등록
server.resource(
    'example-file',
    'file://example.txt',
    {
        name: '예시 텍스트 파일',
        description: '예시 텍스트 파일 설명',
        mimeType: 'text/plain'
    },
    async () => {
        return {
            contents: [
                {
                    uri: 'file://example.txt',
                    mimeType: 'text/plain',
                    text: '예시 파일 내용입니다.'
                }
            ]
        }
    }
)

// 동적 리소스 예시
server.resource(
    'app-settings',
    'config://settings',
    {
        name: '애플리케이션 설정',
        description: '애플리케이션의 현재 설정 정보',
        mimeType: 'application/json'
    },
    async () => {
        const settings = {
            theme: 'dark',
            language: 'ko-KR',
            notifications: true,
            lastUpdated: new Date().toISOString()
        }

        return {
            contents: [
                {
                    uri: 'config://settings',
                    mimeType: 'application/json',
                    text: JSON.stringify(settings, null, 2)
                }
            ]
        }
    }
)
```

## 📦 주요 의존성

- **next**: Vercel에 배포하는 App Router 애플리케이션
- **mcp-handler**: MCP 서버를 Web `Request` 핸들러로 연결
- **@modelcontextprotocol/server**: MCP 프로토콜 서버 SDK
- **zod**: TypeScript 우선 스키마 검증 라이브러리

## 🔧 스크립트

- `pnpm dev`: Next.js 개발 서버
- `pnpm build`: 프로덕션 빌드
- `pnpm start`: 프로덕션 서버

## 📋 사용 예시

### 완전한 서버 예시

```typescript
import { createMcpHandler } from 'mcp-handler'
import { z } from 'zod'

// app/api/mcp/route.ts 에서 요청마다 서버를 만듭니다.
const handler = createMcpHandler(
    (server) => {
        // 아래에 있는 도구와 리소스 등록을 이 콜백 안에서 호출합니다.

// 간단한 인사 도구
server.tool(
    'greet',
    {
        name: z.string().describe('인사할 사람의 이름'),
        language: z
            .enum(['ko', 'en'])
            .optional()
            .default('ko')
            .describe('인사 언어 (기본값: ko)')
    },
    async ({ name, language }) => {
        const greeting =
            language === 'ko' ? `안녕하세요, ${name}님!` : `Hello, ${name}!`

        return {
            content: [
                {
                    type: 'text',
                    text: greeting
                }
            ]
        }
    }
)

// 시스템 정보 리소스
server.resource(
    'system-info',
    'system://info',
    {
        name: '시스템 정보',
        description: '서버의 현재 상태 및 시스템 정보',
        mimeType: 'application/json'
    },
    async () => {
        const systemInfo = {
            server: 'my-mcp-server',
            version: '1.0.0',
            timestamp: new Date().toISOString(),
            uptime: process.uptime()
        }

        return {
            contents: [
                {
                    uri: 'system://info',
                    mimeType: 'application/json',
                    text: JSON.stringify(systemInfo, null, 2)
                }
            ]
        }
    }
)

    },
    {
        serverInfo: {
            name: 'my-mcp-server',
            version: '1.0.0'
        }
    }
)

export { handler as GET, handler as POST }
```

## 🔧 Cursor MCP 연결

`pnpm dev`로 서버를 띄운 뒤, 로컬 전용 `.cursor/mcp.json`을 만듭니다. 이 파일은 Cloudflare API 토큰이 들어갈 수 있어 Git에 포함하지 않습니다.

```json
{
    "mcpServers": {
        "typescript-mcp-server": {
            "url": "http://localhost:3000/api/mcp",
            "headers": {
                "CLOUDFLARE_ACCOUNT_ID": "계정 ID",
                "CLOUDFLARE_API_TOKEN": "API 토큰"
            }
        }
    }
}
```

`generate_image`만 이 두 헤더를 사용하고, 다른 도구는 헤더 없이도 호출할 수 있습니다. 배포한 서버에 연결할 때는 `url`을 `https://<project>.vercel.app/api/mcp`로 바꿉니다.

### 테스트 명령어

Cursor MCP에서 다음과 같이 테스트해볼 수 있습니다:

- "5 더하기 3은 얼마야?" (계산기 도구 테스트)
- "안녕하세요 라고 인사해줘" (인사 도구 테스트)
- 서버 정보 리소스 조회

## 🔗 참고 자료

- [Model Context Protocol 공식 문서](https://modelcontextprotocol.io/)
- [Vercel에 MCP 서버 배포](https://vercel.com/docs/mcp/deploy-mcp-servers-to-vercel)
- [mcp-handler](https://github.com/vercel/mcp-handler)
- [Zod 문서](https://zod.dev/)

## 📄 라이선스

MIT
