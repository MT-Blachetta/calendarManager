import createClient, { type Client } from 'openapi-fetch'
import type { paths } from './schema'
import { backendUrl } from './backend'
import { currentLocale, t } from '@/i18n'
import { DEFAULT_BACKEND, toBaseUrl } from '@/lib/backend'

/** RFC 9457 problem details as returned by the backend. */
export interface Problem {
  title?: string
  detail?: string
  status?: number
  errors?: Record<string, string>
}

export class ApiError extends Error {
  readonly status: number
  readonly detail: string
  readonly fieldErrors: Record<string, string>

  constructor(status: number, problem: Problem | undefined, options?: ErrorOptions) {
    const detail = problem?.detail ?? problem?.title ?? t('errors.requestFailed', { status })
    super(detail, options)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = problem?.errors ?? {}
    const fields = Object.entries(this.fieldErrors)
      .map(([field, message]) => `${field}: ${message}`)
      .join('; ')
    this.detail = fields ? `${detail} ${fields}` : detail
  }
}

function createApiClient(baseUrl: string): Client<paths> {
  const client = createClient<paths>({ baseUrl })
  // The backend localizes error messages (problem details) by Accept-Language.
  client.use({
    onRequest({ request }) {
      request.headers.set('Accept-Language', currentLocale())
      return request
    },
  })
  return client
}

let current: { baseUrl: string; client: Client<paths> } | undefined

function currentClient(): Client<paths> {
  const baseUrl = backendUrl.value ?? toBaseUrl(DEFAULT_BACKEND)
  if (current?.baseUrl !== baseUrl) current = { baseUrl, client: createApiClient(baseUrl) }
  return current.client
}

/**
 * Typed API client. Requests go directly to the backend configured on the start page / in the settings
 * (cross-origin, so the backend must allow this app's origin via CORS). Changing the address takes effect with
 * the next request.
 */
export const api: Client<paths> = new Proxy({} as Client<paths>, {
  get: (_target, property) => Reflect.get(currentClient(), property),
})

/** Unwraps an openapi-fetch result, throwing an {@link ApiError} on non-2xx responses. */
export async function unwrap<T>(
  promise: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  let result: { data?: T; error?: unknown; response: Response }
  try {
    result = await promise
  } catch (cause) {
    const url = backendUrl.value ?? toBaseUrl(DEFAULT_BACKEND)
    throw new ApiError(0, { detail: t('errors.backendUnreachable', { url }) }, { cause })
  }
  if (!result.response.ok) {
    throw new ApiError(result.response.status, result.error as Problem | undefined)
  }
  return result.data as T
}
