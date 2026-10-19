// Cliente HTTP do SUMAD: sessão Django (cookie HttpOnly `sessionid`) + CSRF (`csrftoken` → X-CSRFToken).

const BASE = import.meta.env.VITE_API_BASE ?? '/api/v1'

export const UNAUTHORIZED_EVENT = 'sumad:unauthorized'

export class ApiError extends Error {
  status: number
  data: unknown
  constructor(status: number, data: unknown) {
    super(extractMessage(data) ?? `Erro ${status}`)
    this.status = status
    this.data = data
  }
}

// DRF responde {detail}, {non_field_errors: [...]} ou {campo: [...]}.
function extractMessage(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') return
  const d = data as Record<string, unknown>
  if (typeof d.detail === 'string') return d.detail
  for (const v of Object.values(d)) {
    if (Array.isArray(v) && typeof v[0] === 'string') return v[0]
    if (typeof v === 'string') return v
  }
}

function getCookie(name: string) {
  const hit = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : undefined
}

export async function ensureCsrf(force = false) {
  if (!force && getCookie('csrftoken')) return
  await fetch(`${BASE}/auth/csrf/`, { credentials: 'include' })
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  query?: Record<string, string | number | undefined>
  signal?: AbortSignal
}

export async function api<T>(path: string, { method = 'GET', body, query, signal }: Options = {}): Promise<T> {
  const unsafe = method !== 'GET'
  if (unsafe) await ensureCsrf()

  const qs = query
    ? '?' + new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)]))
    : ''

  const headers: Record<string, string> = { Accept: 'application/json' }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (unsafe) headers['X-CSRFToken'] = getCookie('csrftoken') ?? ''

  const res = await fetch(`${BASE}${path}${qs}`, {
    method,
    credentials: 'include',
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  const data = res.status === 204 ? undefined : await res.json().catch(() => undefined)

  if (!res.ok) {
    if ((res.status === 401 || res.status === 403) && !path.startsWith('/auth/')) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    throw new ApiError(res.status, data)
  }
  return data as T
}
