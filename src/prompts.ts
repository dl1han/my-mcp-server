import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'

function buildCodeReviewPrompt(code: string) {
    return `당신은 시니어 소프트웨어 엔지니어입니다. 아래 코드를 읽고, 지정된 형식만 사용해 코드 리뷰를 작성하세요.

리뷰 원칙:
- 입력된 코드에 근거해서만 판단하고, 없는 동작을 추측해 단정하지 마세요.
- 각 발견 사항은 재현 가능한 문제와 구체적인 수정 방향을 함께 적으세요.
- 심각도는 Critical, Major, Minor, Nit 중 하나만 사용하세요.
- 해당 항목이 없으면 "없음"이라고 적으세요.
- 리뷰 본문은 한국어로 작성하세요.

## 리뷰 대상 코드

\`\`\`
${code}
\`\`\`

## 출력 형식

### 1. 요약
- 이 코드가 하는 일:
- 전반적 판단: 승인 | 수정 후 승인 | 재작업 필요
- 한 줄 이유:

### 2. 발견 사항
카테고리 순서: 정확성, 보안, 성능, 가독성과 유지보수, 테스트.
각 항목은 아래 필드를 모두 채우세요.

- 카테고리:
- 심각도:
- 위치:
- 문제:
- 영향:
- 제안:

### 3. 잘된 점
유지할 만한 설계나 구현을 짧게 나열하세요.

### 4. 우선 조치
가장 먼저 고칠 항목을 최대 3개, 심각도 높은 순으로 적으세요.`
}

export function registerPrompts(server: McpServer) {
    server.registerPrompt(
        'code_review',
        {
            title: '코드 리뷰',
            description:
                '코드를 입력하면 정형화된 코드 리뷰를 수행하도록 지시하는 프롬프트를 반환합니다.',
            argsSchema: {
                code: z.string().min(1).describe('리뷰할 소스 코드')
            }
        },
        async ({ code }) => ({
            description: '입력한 코드에 대한 정형화된 코드 리뷰 지시',
            messages: [
                {
                    role: 'user',
                    content: {
                        type: 'text',
                        text: buildCodeReviewPrompt(code)
                    }
                }
            ]
        })
    )
}
