import { describe, expect, it } from 'vitest'
import { DEFAULT_BACKEND, parseBackendInput, parseBaseUrl, toBaseUrl } from '../backend'

function url(host: string, port = '') {
  const result = parseBackendInput(host, port)
  return result.ok ? toBaseUrl(result.address) : result.error
}

describe('parseBackendInput', () => {
  it('falls back to localhost:8080 for empty fields', () => {
    expect(parseBackendInput('', '')).toEqual({ ok: true, address: DEFAULT_BACKEND })
    expect(url('  ', ' ')).toBe('http://localhost:8080')
    expect(url('', '9000')).toBe('http://localhost:9000')
    expect(url('192.168.1.20')).toBe('http://192.168.1.20:8080')
  })

  it('accepts host names and IP addresses', () => {
    expect(url('192.168.1.20', '8081')).toBe('http://192.168.1.20:8081')
    expect(url('Calendar-Server.local', '8080')).toBe('http://calendar-server.local:8080')
    expect(url('::1', '8080')).toBe('http://[::1]:8080')
    expect(url('[fe80::1]', '9000')).toBe('http://[fe80::1]:9000')
  })

  it('takes the port from the host field unless the port field is filled in', () => {
    expect(url('nas.local:9090')).toBe('http://nas.local:9090')
    expect(url('[::1]:9090')).toBe('http://[::1]:9090')
    expect(url('nas.local:9090', '7000')).toBe('http://nas.local:7000')
    expect(url('nas.local:80')).toBe('http://nas.local:80')
  })

  it('accepts pasted URLs', () => {
    expect(url('https://cal.example.org')).toBe('https://cal.example.org:443')
    expect(url('http://cal.example.org/')).toBe('http://cal.example.org:80')
    expect(url('http://10.0.0.5:8080/swagger-ui.html')).toBe('http://10.0.0.5:8080')
    expect(url('HTTPS://10.0.0.5:8443', '')).toBe('https://10.0.0.5:8443')
  })

  it.each(['my host', 'ftp://server', 'user@server', 'server/api', 'server?x', '[::1', 'a:b:c:z'])(
    'rejects the invalid host %j',
    (host) => expect(url(host)).toBe('invalidHost'),
  )

  it.each(['0', '65536', 'abc', '80.5', '-1', '123456'])('rejects the invalid port %j', (port) =>
    expect(url('localhost', port)).toBe('invalidPort'),
  )

  it('rejects an invalid port in the host field', () => {
    expect(url('localhost:99999')).toBe('invalidPort')
  })
})

describe('parseBaseUrl', () => {
  it('round-trips base URLs', () => {
    for (const base of ['http://localhost:8080', 'https://cal.example.org:443', 'http://[::1]:9000']) {
      expect(toBaseUrl(parseBaseUrl(base)!)).toBe(base)
    }
  })

  it('rejects values without http(s) scheme', () => {
    expect(parseBaseUrl('')).toBeNull()
    expect(parseBaseUrl('localhost:8080')).toBeNull()
    expect(parseBaseUrl('null')).toBeNull()
    expect(parseBaseUrl('http://bad host')).toBeNull()
  })
})
