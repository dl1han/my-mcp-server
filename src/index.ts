import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { loadEnvFile } from 'node:process'
import { fileURLToPath } from 'node:url'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { z } from 'zod'
import { registerPrompts } from './prompts.js'
import { registerMockResources } from './resources.js'

const envFilePath = join(dirname(fileURLToPath(import.meta.url)), '..', '.env')
if (existsSync(envFilePath)) {
    loadEnvFile(envFilePath)
}

// Create server instance
const server = new McpServer({
    name: 'typescript-mcp-server',
    version: '1.0.0'
})

server.registerTool(
    'greet',
    {
        description: '이름과 언어를 입력하면 인사말을 반환합니다.',
        inputSchema: z.object({
            name: z.string().describe('인사할 사람의 이름'),
            language: z
                .enum(['ko', 'en'])
                .optional()
                .default('en')
                .describe('인사 언어 (기본값: en)')
        }),
        outputSchema: z.object({
            content: z
                .array(
                    z.object({
                        type: z.literal('text'),
                        text: z.string().describe('인사말')
                    })
                )
                .describe('인사말')
        })
    },
    async ({ name, language }) => {
        const greeting =
            language === 'ko'
                ? `안녕하세요, ${name}님!`
                : `Hey there, ${name}! 👋 Nice to meet you!`

        return {
            content: [
                {
                    type: 'text' as const,
                    text: greeting
                }
            ],
            structuredContent: {
                content: [
                    {
                        type: 'text' as const,
                        text: greeting
                    }
                ]
            }
        }
    }
)

const operations = {
    add: { symbol: '+', calculate: (a: number, b: number) => a + b },
    subtract: { symbol: '-', calculate: (a: number, b: number) => a - b },
    multiply: { symbol: '*', calculate: (a: number, b: number) => a * b },
    divide: { symbol: '/', calculate: (a: number, b: number) => a / b }
} as const

server.registerTool(
    'calc',
    {
        description: '두 숫자를 받아 사칙연산 결과를 반환합니다.',
        inputSchema: z.object({
            a: z.number().describe('첫 번째 숫자'),
            b: z.number().describe('두 번째 숫자'),
            operation: z
                .enum(['add', 'subtract', 'multiply', 'divide'])
                .describe('사칙연산 종류: add(+), subtract(-), multiply(*), divide(/)')
        }),
        outputSchema: z.object({
            expression: z.string().describe('계산식'),
            result: z.number().describe('계산 결과')
        })
    },
    async ({ a, b, operation }) => {
        if (operation === 'divide' && b === 0) {
            return {
                isError: true,
                content: [
                    {
                        type: 'text' as const,
                        text: '0으로 나눌 수 없습니다.'
                    }
                ]
            }
        }

        const { symbol, calculate } = operations[operation]
        const result = calculate(a, b)
        const expression = `${a} ${symbol} ${b} = ${result}`

        return {
            content: [
                {
                    type: 'text' as const,
                    text: expression
                }
            ],
            structuredContent: {
                expression,
                result
            }
        }
    }
)

const weatherDescriptions: Record<number, string> = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    56: 'Light freezing drizzle',
    57: 'Dense freezing drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    66: 'Light freezing rain',
    67: 'Heavy freezing rain',
    71: 'Slight snowfall',
    73: 'Moderate snowfall',
    75: 'Heavy snowfall',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    97: 'Heavy thunderstorm',
    99: 'Thunderstorm with heavy hail'
}

function toolError(message: string) {
    return {
        isError: true as const,
        content: [
            {
                type: 'text' as const,
                text: message
            }
        ]
    }
}

server.registerTool(
    'geo_code',
    {
        description: '도시 이름을 입력하면 위도와 경도 좌표를 반환합니다.',
        inputSchema: z.object({
            city: z.string().describe('검색할 도시 이름')
        }),
        outputSchema: z.object({
            name: z.string().describe('지명'),
            country: z.string().describe('국가'),
            latitude: z.number().describe('위도'),
            longitude: z.number().describe('경도'),
            timezone: z.string().describe('시간대')
        })
    },
    async ({ city }) => {
        const url = new URL('https://geocoding-api.open-meteo.com/v1/search')
        url.searchParams.set('name', city)
        url.searchParams.set('count', '1')
        url.searchParams.set('language', 'ko')

        let response: Response
        try {
            response = await fetch(url)
        } catch (error) {
            const message =
                error instanceof Error ? error.message : '네트워크 요청에 실패했습니다.'
            return toolError(`도시 좌표를 가져오지 못했습니다. ${message}`)
        }

        if (!response.ok) {
            return toolError(
                `도시 좌표를 가져오지 못했습니다. HTTP ${response.status}`
            )
        }

        const data = (await response.json()) as {
            results?: Array<{
                name: string
                country?: string
                latitude: number
                longitude: number
                timezone?: string
            }>
        }
        const location = data.results?.[0]

        if (!location) {
            return toolError(`'${city}'에 해당하는 도시를 찾지 못했습니다.`)
        }

        const result = {
            name: location.name,
            country: location.country ?? '',
            latitude: location.latitude,
            longitude: location.longitude,
            timezone: location.timezone ?? ''
        }

        return {
            content: [
                {
                    type: 'text' as const,
                    text: `${result.name}, ${result.country}: ${result.latitude}, ${result.longitude}`
                }
            ],
            structuredContent: result
        }
    }
)

server.registerTool(
    'get_weather',
    {
        description: '위도와 경도를 입력하면 해당 좌표의 현재 날씨를 반환합니다.',
        inputSchema: z.object({
            latitude: z.number().min(-90).max(90).describe('위도 (-90~90)'),
            longitude: z.number().min(-180).max(180).describe('경도 (-180~180)')
        }),
        outputSchema: z.object({
            temperature: z.number().describe('기온 (섭씨)'),
            humidity: z.number().describe('상대습도 (%)'),
            windSpeed: z.number().describe('풍속 (km/h)'),
            precipitation: z.number().describe('강수량 (mm)'),
            weatherCode: z.number().describe('WMO 날씨 코드'),
            weather: z.string().describe('날씨 설명'),
            time: z.string().describe('관측 시각')
        })
    },
    async ({ latitude, longitude }) => {
        const url = new URL('https://api.open-meteo.com/v1/forecast')
        url.searchParams.set('latitude', String(latitude))
        url.searchParams.set('longitude', String(longitude))
        url.searchParams.set(
            'current',
            'temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation'
        )
        url.searchParams.set('timezone', 'auto')

        let response: Response
        try {
            response = await fetch(url)
        } catch (error) {
            const message =
                error instanceof Error ? error.message : '네트워크 요청에 실패했습니다.'
            return toolError(`날씨를 가져오지 못했습니다. ${message}`)
        }

        if (!response.ok) {
            return toolError(`날씨를 가져오지 못했습니다. HTTP ${response.status}`)
        }

        const data = (await response.json()) as {
            current?: {
                time?: string
                temperature_2m?: number
                relative_humidity_2m?: number
                weather_code?: number
                wind_speed_10m?: number
                precipitation?: number
            }
        }
        const current = data.current

        if (
            !current ||
            current.temperature_2m === undefined ||
            current.relative_humidity_2m === undefined ||
            current.weather_code === undefined ||
            current.wind_speed_10m === undefined ||
            current.precipitation === undefined ||
            current.time === undefined
        ) {
            return toolError('날씨 응답에 현재 기상 정보가 없습니다.')
        }

        const weather =
            weatherDescriptions[current.weather_code] ?? 'Unknown'
        const result = {
            temperature: current.temperature_2m,
            humidity: current.relative_humidity_2m,
            windSpeed: current.wind_speed_10m,
            precipitation: current.precipitation,
            weatherCode: current.weather_code,
            weather,
            time: current.time
        }

        return {
            content: [
                {
                    type: 'text' as const,
                    text: `${result.time}: ${result.weather}, ${result.temperature}°C, 습도 ${result.humidity}%, 풍속 ${result.windSpeed} km/h, 강수 ${result.precipitation} mm`
                }
            ],
            structuredContent: result
        }
    }
)

const FLUX_SCHNELL_MODEL = '@cf/black-forest-labs/flux-1-schnell'

server.registerTool(
    'generate_image',
    {
        description:
            '프롬프트로 이미지를 생성합니다. Cloudflare Workers AI의 Flux Schnell 모델을 사용합니다.',
        inputSchema: z.object({
            prompt: z
                .string()
                .min(1)
                .max(2048)
                .describe('생성할 이미지에 대한 설명 (1~2048자)'),
            steps: z
                .number()
                .int()
                .min(1)
                .max(8)
                .optional()
                .default(4)
                .describe('디퓨전 스텝 수 (1~8, 기본값 4)'),
            seed: z
                .number()
                .int()
                .min(0)
                .optional()
                .describe('재현용 시드. 생략하면 모델 기본값을 사용합니다.')
        }),
        outputSchema: z.object({
            prompt: z.string().describe('생성에 사용한 프롬프트'),
            mimeType: z.literal('image/jpeg').describe('이미지 MIME 타입')
        })
    },
    async ({ prompt, steps, seed }) => {
        const accountId = process.env.CLOUDFLARE_ACCOUNT_ID
        const apiToken = process.env.CLOUDFLARE_API_TOKEN

        if (!accountId || !apiToken) {
            return toolError(
                'CLOUDFLARE_ACCOUNT_ID와 CLOUDFLARE_API_TOKEN 환경 변수가 필요합니다.'
            )
        }

        const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${FLUX_SCHNELL_MODEL}`
        const body: { prompt: string; steps: number; seed?: number } = {
            prompt,
            steps
        }
        if (seed !== undefined) {
            body.seed = seed
        }

        let response: Response
        try {
            response = await fetch(url, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${apiToken}`,
                    'Content-Type': 'application/json',
                    Accept: 'application/json'
                },
                body: JSON.stringify(body)
            })
        } catch (error) {
            const message =
                error instanceof Error ? error.message : '네트워크 요청에 실패했습니다.'
            return toolError(`이미지를 생성하지 못했습니다. ${message}`)
        }

        if (!response.ok) {
            return toolError(`이미지를 생성하지 못했습니다. HTTP ${response.status}`)
        }

        const data = (await response.json()) as {
            success?: boolean
            errors?: Array<{ message?: string }>
            result?: { image?: string }
        }

        if (data.success === false) {
            const detail =
                data.errors
                    ?.map((error) => error.message)
                    .filter((message): message is string => Boolean(message))
                    .join(', ') || 'Workers AI 요청이 실패했습니다.'
            return toolError(`이미지를 생성하지 못했습니다. ${detail}`)
        }

        const image = data.result?.image
        if (!image) {
            return toolError('이미지 응답에 base64 데이터가 없습니다.')
        }

        const mimeType = 'image/jpeg' as const
        const summary = `이미지를 생성했습니다. (${mimeType})`

        return {
            content: [
                {
                    type: 'text' as const,
                    text: summary
                },
                {
                    type: 'image' as const,
                    data: image,
                    mimeType
                }
            ],
            structuredContent: {
                prompt,
                mimeType
            }
        }
    }
)

registerPrompts(server)
registerMockResources(server)

server
    .connect(new StdioServerTransport())
    .catch(console.error)
    .then(() => {
        console.error('MCP server started')
    })
