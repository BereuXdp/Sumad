const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const brlCompact = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', notation: 'compact', maximumFractionDigits: 1 })

export const money = (v: number) => brl.format(v)
export const moneyCompact = (v: number) => brlCompact.format(v)
export const n = (s: string) => Number(s)

export const shortDate = (iso: string) => {
  const [y, mo, d] = iso.split('-')
  return `${d}/${mo}/${y}`
}

export const longToday = (d: Date) =>
  d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

export const initials = (name: string) =>
  name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') || '?'

// logo_url vem absoluto (https://sumad.devmais.com/api/v1/...). Em dev passamos pelo proxy usando só o caminho.
export const orgLogoSrc = (url: string) => {
  try {
    const u = new URL(url, window.location.origin)
    return u.pathname.startsWith('/api/') ? u.pathname + u.search : url
  } catch {
    return url
  }
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export type PeriodKey = 'mes' | 'anterior' | 'trimestre' | 'ano'

export function periodRange(p: PeriodKey, today = new Date()) {
  const y = today.getFullYear()
  const mo = today.getMonth()
  const [from, to] =
    p === 'mes' ? [new Date(y, mo, 1), new Date(y, mo + 1, 0)]
    : p === 'anterior' ? [new Date(y, mo - 1, 1), new Date(y, mo, 0)]
    : p === 'trimestre' ? [new Date(y, mo - (mo % 3), 1), new Date(y, mo - (mo % 3) + 3, 0)]
    : [new Date(y, 0, 1), new Date(y, 11, 31)]
  return { date_from: iso(from), date_to: iso(to) }
}

// Aceita 'YYYY-MM-DD' ou datetime ISO. Vazio vira travessão.
export const fmtDate = (s?: string | null) => {
  if (!s) return '—'
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return shortDate(s)
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString('pt-BR')
}

export const fmtDateTime = (s?: string | null) => {
  if (!s) return '—'
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? s : d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

export const fmtMoney = (s?: string | number | null) => (s === null || s === undefined || s === '' ? '—' : money(Number(s)))

export const fmtQty = (s?: string | number | null) =>
  s === null || s === undefined || s === '' ? '—' : Number(s).toLocaleString('pt-BR', { maximumFractionDigits: 3 })
