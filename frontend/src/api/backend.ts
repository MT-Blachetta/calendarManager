import { computed } from 'vue'
import { useStorage } from '@vueuse/core'
import { parseBaseUrl, toBaseUrl, type BackendAddress } from '@/lib/backend'

export const BACKEND_STORAGE_KEY = 'cm.backendUrl'

/**
 * Base URL of the REST API, e.g. `http://localhost:8080`, persisted in localStorage.
 * `null` until the user has entered an address on the start page (invalid stored values count as unset).
 * Shared across tabs: VueUse picks up changes made in another tab.
 */
export const backendUrl = useStorage<string | null>(BACKEND_STORAGE_KEY, null, undefined, {
  serializer: {
    read: (raw: string): string | null => {
      const address = parseBaseUrl(raw)
      return address ? toBaseUrl(address) : null
    },
    write: (value: string | null): string => value ?? '',
  },
})

/** The configured address, or `null` when none is stored yet. */
export const backendAddress = computed<BackendAddress | null>(() =>
  backendUrl.value ? parseBaseUrl(backendUrl.value) : null,
)

export function isBackendConfigured(): boolean {
  return backendUrl.value !== null
}

export function saveBackend(address: BackendAddress) {
  backendUrl.value = toBaseUrl(address)
}

/**
 * - `ok`: the address answers like a calendarManager backend.
 * - `unreachable`: no answer (not running, wrong address, firewall, timeout, or blocked by CORS; the browser does
 *   not tell these apart).
 * - `unexpected`: something answered, but not with the calendar API.
 */
export type BackendCheck = 'ok' | 'unreachable' | 'unexpected'

const CHECK_TIMEOUT_MS = 5000

/** Probes `GET /api/views`, which every calendarManager backend answers with a JSON array. */
export async function checkBackend(address: BackendAddress): Promise<BackendCheck> {
  let response: Response
  try {
    response = await fetch(`${toBaseUrl(address)}/api/views`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
    })
  } catch {
    return 'unreachable'
  }
  if (!response.ok) return 'unexpected'
  try {
    return Array.isArray(await response.json()) ? 'ok' : 'unexpected'
  } catch {
    return 'unexpected'
  }
}
