import { ResourceTemplate, type McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { ErrorCode, McpError } from '@modelcontextprotocol/sdk/types.js'
import { findMockCity, mockCities, type MockCity } from './mock-data.js'

const mimeType = 'application/json'

function cityUri(cityId: string) {
    return `mock://cities/${cityId}`
}

function toJson(value: unknown) {
    return JSON.stringify(value, null, 2)
}

function citySummary(city: MockCity) {
    return {
        uri: cityUri(city.id),
        name: city.name,
        title: `${city.name} 목업`,
        description: `${city.name}, ${city.country}의 좌표와 목업 날씨`,
        mimeType
    }
}

export function registerMockResources(server: McpServer) {
    server.registerResource(
        'mock-cities',
        'mock://cities',
        {
            title: '목업 도시 목록',
            description: '서버에 들어 있는 도시 좌표와 날씨 목업 데이터 전체',
            mimeType
        },
        async (uri) => ({
            contents: [
                {
                    uri: uri.href,
                    mimeType,
                    text: toJson({ cities: mockCities })
                }
            ]
        })
    )

    server.registerResource(
        'mock-city',
        new ResourceTemplate('mock://cities/{cityId}', {
            list: async () => ({
                resources: mockCities.map(citySummary)
            }),
            complete: {
                cityId: (value) =>
                    mockCities
                        .map((city) => city.id)
                        .filter((id) => id.startsWith(value.toLowerCase()))
            }
        }),
        {
            title: '목업 도시',
            description: '도시 id로 해당 도시의 좌표와 목업 날씨를 반환합니다.',
            mimeType
        },
        async (uri, { cityId }) => {
            const id = Array.isArray(cityId) ? cityId[0] : cityId
            const city = id ? findMockCity(id) : undefined

            if (!city) {
                throw new McpError(
                    ErrorCode.InvalidParams,
                    `목업 데이터에 '${id ?? ''}' 도시가 없습니다.`
                )
            }

            return {
                contents: [
                    {
                        uri: uri.href,
                        mimeType,
                        text: toJson(city)
                    }
                ]
            }
        }
    )
}
