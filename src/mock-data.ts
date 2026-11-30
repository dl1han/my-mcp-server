export type MockWeather = {
    temperature: number
    humidity: number
    windSpeed: number
    precipitation: number
    weatherCode: number
    weather: string
    time: string
}

export type MockCity = {
    id: string
    name: string
    country: string
    latitude: number
    longitude: number
    timezone: string
    weather: MockWeather
}

export const mockCities: MockCity[] = [
    {
        id: 'seoul',
        name: '서울',
        country: '대한민국',
        latitude: 37.5665,
        longitude: 126.978,
        timezone: 'Asia/Seoul',
        weather: {
            temperature: 8.2,
            humidity: 46,
            windSpeed: 11.4,
            precipitation: 0,
            weatherCode: 1,
            weather: 'Mainly clear',
            time: '2026-11-30T14:00'
        }
    },
    {
        id: 'busan',
        name: '부산',
        country: '대한민국',
        latitude: 35.1796,
        longitude: 129.0756,
        timezone: 'Asia/Seoul',
        weather: {
            temperature: 12.6,
            humidity: 58,
            windSpeed: 18.1,
            precipitation: 0.2,
            weatherCode: 3,
            weather: 'Overcast',
            time: '2026-11-30T14:00'
        }
    },
    {
        id: 'tokyo',
        name: '도쿄',
        country: '일본',
        latitude: 35.6762,
        longitude: 139.6503,
        timezone: 'Asia/Tokyo',
        weather: {
            temperature: 14.1,
            humidity: 62,
            windSpeed: 9.7,
            precipitation: 1.4,
            weatherCode: 61,
            weather: 'Slight rain',
            time: '2026-11-30T14:00'
        }
    },
    {
        id: 'new-york',
        name: '뉴욕',
        country: '미국',
        latitude: 40.7128,
        longitude: -74.006,
        timezone: 'America/New_York',
        weather: {
            temperature: 6.4,
            humidity: 71,
            windSpeed: 22.5,
            precipitation: 0,
            weatherCode: 2,
            weather: 'Partly cloudy',
            time: '2026-11-30T00:00'
        }
    }
]

export function findMockCity(cityId: string): MockCity | undefined {
    const normalized = cityId.trim().toLowerCase()
    return mockCities.find(
        (city) => city.id === normalized || city.name === cityId.trim()
    )
}
