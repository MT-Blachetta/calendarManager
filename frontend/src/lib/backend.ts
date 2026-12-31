/** Address of the calendarManager REST API (host and port as entered on the start page or in the settings). */
export interface BackendAddress {
  protocol: 'http' | 'https'
  /** Host name or IP address; IPv6 addresses in brackets, e.g. `[::1]`. */
  host: string
  port: number
}

/** Used for empty input fields (shown as placeholders). */
export const DEFAULT_BACKEND: BackendAddress = { protocol: 'http', host: 'localhost', port: 8080 }

export type BackendInputError = 'invalidHost' | 'invalidPort'

export type BackendInputResult = { ok: true; address: BackendAddress } | { ok: false; error: BackendInputError }

const DEFAULT_PORTS = { http: 80, https: 443 } as const

function parsePort(raw: string): number | null {
  if (!/^\d{1,5}$/.test(raw)) return null
  const port = Number(raw)
  return port >= 1 && port <= 65535 ? port : null
}

/**
 * Parses host and port as typed by the user.
 *
 * - Empty fields fall back to {@link DEFAULT_BACKEND} (`localhost`, `8080`).
 * - The host may be a bare host name or IP (`192.168.1.20`, `::1`), may carry a port (`nas.local:9090`), or may be
 *   a pasted URL (`https://cal.example.org:8443/swagger-ui.html`; the path is ignored). A URL selects the protocol;
 *   otherwise it is `http`.
 * - A filled-in port field wins over a port in the host field. Without any port, a URL uses its protocol's default
 *   port (80/443) and a bare host uses 8080.
 */
export function parseBackendInput(hostInput: string, portInput: string): BackendInputResult {
  let rest = hostInput.trim()
  let protocol: BackendAddress['protocol'] = DEFAULT_BACKEND.protocol
  let fromUrl = false

  const scheme = /^([a-z][a-z0-9+.-]*):\/\//i.exec(rest)
  if (scheme) {
    const name = scheme[1]!.toLowerCase()
    if (name !== 'http' && name !== 'https') return { ok: false, error: 'invalidHost' }
    protocol = name
    fromUrl = true
    rest = rest.slice(scheme[0].length)
  }

  let authority = fromUrl ? rest.split(/[/?#]/)[0]! : rest
  // A bare IPv6 address has several colons and cannot carry a port; bracket it for URL parsing.
  if (!authority.startsWith('[') && (authority.match(/:/g)?.length ?? 0) > 1) authority = `[${authority}]`

  const parts = /^(\[[^\]]*\]|[^:[\]]*)(?::(\d*))?$/.exec(authority)
  if (!parts) return { ok: false, error: 'invalidHost' }
  const hostPart = parts[1] || DEFAULT_BACKEND.host
  const portInHost = parts[2] ?? ''

  let host: string
  try {
    const url = new URL(`http://${hostPart}`)
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash || !url.hostname) {
      return { ok: false, error: 'invalidHost' }
    }
    host = url.hostname
  } catch {
    return { ok: false, error: 'invalidHost' }
  }

  const portField = portInput.trim()
  let port: number | null
  if (portField) port = parsePort(portField)
  else if (portInHost) port = parsePort(portInHost)
  else port = fromUrl ? DEFAULT_PORTS[protocol] : DEFAULT_BACKEND.port
  if (port === null) return { ok: false, error: 'invalidPort' }

  return { ok: true, address: { protocol, host, port } }
}

/** Base URL without trailing slash, e.g. `http://localhost:8080`. */
export function toBaseUrl(address: BackendAddress): string {
  return `${address.protocol}://${address.host}:${address.port}`
}

/** Parses a stored base URL (see {@link toBaseUrl}); `null` if it is not a valid http(s) URL. */
export function parseBaseUrl(raw: string): BackendAddress | null {
  if (!/^https?:\/\//i.test(raw.trim())) return null
  const result = parseBackendInput(raw, '')
  return result.ok ? result.address : null
}
