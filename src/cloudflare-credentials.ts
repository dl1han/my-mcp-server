import { AsyncLocalStorage } from 'node:async_hooks'

export const CLOUDFLARE_ACCOUNT_ID_HEADER = 'CLOUDFLARE_ACCOUNT_ID'
export const CLOUDFLARE_API_TOKEN_HEADER = 'CLOUDFLARE_API_TOKEN'

type CloudflareCredentials = {
    accountId?: string
    apiToken?: string
}

const credentialStore = new AsyncLocalStorage<CloudflareCredentials>()

export function runWithCloudflareCredentials<T>(
    credentials: CloudflareCredentials,
    callback: () => T
): T {
    return credentialStore.run(credentials, callback)
}

export function getCloudflareCredentials() {
    const stored = credentialStore.getStore()
    const accountId = stored?.accountId?.trim()
    const apiToken = stored?.apiToken?.trim()

    return {
        accountId: accountId || undefined,
        apiToken: apiToken || undefined
    }
}
