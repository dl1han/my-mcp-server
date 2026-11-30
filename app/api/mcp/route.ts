import { createMcpHandler } from 'mcp-handler'
import {
    CLOUDFLARE_ACCOUNT_ID_HEADER,
    CLOUDFLARE_API_TOKEN_HEADER,
    runWithCloudflareCredentials
} from '../../../src/cloudflare-credentials'
import { registerMcpServer } from '../../../src/index'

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

const handler = (request: Request) => {
    const accountId =
        request.headers.get(CLOUDFLARE_ACCOUNT_ID_HEADER)?.trim() || undefined
    const apiToken =
        request.headers.get(CLOUDFLARE_API_TOKEN_HEADER)?.trim() || undefined

    return runWithCloudflareCredentials({ accountId, apiToken }, () =>
        mcpHandler(request)
    )
}

export const runtime = 'nodejs'
export const maxDuration = 60

export { handler as GET, handler as POST }
