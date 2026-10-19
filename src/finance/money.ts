// Conversões entre o que o usuário digita ("1.234,56") e o decimal da API ("1234.56").

export function parseBRL(input: string): number {
  const s = input.trim().replace(/[R$\s]/g, '')
  if (!s) return NaN
  // "1.234,56" → 1234.56 · "1234.56" → 1234.56 · "1234,5" → 1234.5
  const normalized = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s
  const n = Number(normalized)
  return Number.isFinite(n) ? n : NaN
}

export const toApi = (n: number) => (Math.round(n * 100) / 100).toFixed(2)

export const toInput = (v: string | number | null | undefined) =>
  v === null || v === undefined || v === '' ? '' : Number(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Divide o total em n parcelas iguais; centavos que sobram vão para a última.
export function splitInstallments(total: number, n: number) {
  if (!(total > 0) || n < 1) return []
  const cents = Math.round(total * 100)
  const base = Math.floor(cents / n)
  return Array.from({ length: n }, (_, i) => (i === n - 1 ? cents - base * (n - 1) : base) / 100)
}

const pad = (x: number) => String(x).padStart(2, '0')
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const today = () => isoDate(new Date())

// Mesmo dia nos meses seguintes; dia 31 vira o último dia de meses mais curtos.
export function monthlyDates(first: string, n: number) {
  if (!first) return []
  const [y, m, d] = first.split('-').map(Number)
  return Array.from({ length: n }, (_, i) => {
    const last = new Date(y, m - 1 + i + 1, 0).getDate()
    return isoDate(new Date(y, m - 1 + i, Math.min(d, last)))
  })
}

// Data do formulário (YYYY-MM-DD) → datetime ISO ao meio-dia local, para não "voltar um dia" por fuso.
export const dateToDateTime = (date: string) => new Date(`${date}T12:00:00`).toISOString()
