// Modo demonstração: usuário e dashboard fictícios no mesmo formato da API.
// Nenhum nome ou valor aqui vem da base real.
import type { CurrentUser, FinanceDashboard, FinanceMovement, FinanceCategory, FinanceSeriesPoint } from './types'
import { menu } from '../menu'

export function mockUser(email: string): CurrentUser {
  const local = email.split('@')[0] || 'demo'
  const first = local.charAt(0).toUpperCase() + local.slice(1).split(/[._-]/)[0]
  return {
    id: '00000000-0000-0000-0000-000000000000',
    username: local,
    email,
    first_name: first,
    last_name: '',
    name: first,
    role: 'administrador',
    role_display: 'Administrador (demo)',
    access_profile: null,
    permissions: [...new Set(menu.flatMap((g) => g.items.map((i) => i.perm)))]
      .flatMap((p) => [p, p.replace('.view', '.manage')]),
    organization: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Empresa Demo', legal_name: 'Empresa Demo Ltda', trade_name: 'Empresa Demo',
      tax_id: '00.000.000/0001-00', is_active: true, has_logo: false, logo_url: '',
    },
    is_active: true,
    is_superuser: false,
  }
}

function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }
}

const m = (v: number) => v.toFixed(2)
const pad = (x: number) => String(x).padStart(2, '0')
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parse = (s: string) => new Date(`${s}T12:00:00`)
const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0)
const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

const customers = ['Padaria Bom Grão', 'Clínica Vida Plena', 'Restaurante Sabor da Terra', 'Mercadinho Central', 'Lima & Souza Advogados', 'Academia Movimento', 'Hotel Beira-Mar', 'Café Aroma']
const suppliers = ['Distribuidora Alfa', 'TechPeças Ltda', 'Energia Nordeste', 'Imobiliária Norte', 'Rede Telecom', 'Contabilidade Precisa']
const incomeDescs = ['Manutenção de rede', 'Instalação de câmeras', 'Suporte mensal', 'Troca de servidor', 'Configuração Wi-Fi', 'Visita técnica', 'Notebook + licenças', 'Cabeamento estruturado']
const expenseDescs = ['NF 10234 · Peças', 'Conta de energia', 'Aluguel da sede', 'Link de internet', 'Honorários contábeis', 'NF 10871 · Switches', 'Salário · 1ª quinzena', 'DAS Simples Nacional']

function buckets(from: Date, to: Date) {
  const days = Math.round((to.getTime() - from.getTime()) / 864e5) + 1
  const list: { start: Date; label: string; scale: number }[] = []
  if (days <= 31) {
    for (let i = 0; i < days; i++) {
      const d = new Date(from); d.setDate(d.getDate() + i)
      list.push({ start: d, label: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`, scale: 1 })
    }
    return { bucket: 'day', list }
  }
  if (days <= 100) {
    for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 7)) {
      list.push({ start: new Date(d), label: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`, scale: 7 })
    }
    return { bucket: 'week', list }
  }
  for (let d = new Date(from.getFullYear(), from.getMonth(), 1); d <= to; d.setMonth(d.getMonth() + 1)) {
    list.push({ start: new Date(d), label: MONTHS[d.getMonth()], scale: 30 })
  }
  return { bucket: 'month', list }
}

function movements(r: () => number, kind: 'in' | 'out', count: number, from: Date, spanDays: number, today: Date, overdue = false): FinanceMovement[] {
  const parties = kind === 'in' ? customers : suppliers
  const descs = kind === 'in' ? incomeDescs : expenseDescs
  return Array.from({ length: count }, (_, i) => {
    const due = new Date(from)
    due.setDate(due.getDate() + Math.floor((i / count) * spanDays))
    const diff = Math.round((due.getTime() - today.getTime()) / 864e5)
    const id = `${kind}-${i}-${Math.floor(r() * 1e6).toString(16)}`
    return {
      id, parent_id: id,
      description: descs[Math.floor(r() * descs.length)],
      party_name: parties[Math.floor(r() * parties.length)],
      due_date: iso(due),
      amount: m(Math.round((kind === 'in' ? 180 : 120) + r() * (kind === 'in' ? 4800 : 3200))),
      status: overdue || diff < 0 ? 'OVERDUE' : diff === 0 ? 'DUE_TODAY' : 'PENDING',
    }
  })
}

function categories(r: () => number, names: string[], total: number, ratio: number): FinanceCategory[] {
  const w = names.map((_, i) => (names.length - i) * (0.6 + r()))
  const tw = sum(w)
  return names
    .map((name, i) => ({
      name,
      forecast: m((w[i] / tw) * total),
      actual: m((w[i] / tw) * total * ratio * (0.7 + r() * 0.3)),
      count: 1 + Math.floor(r() * 18),
      percentage: ((w[i] / tw) * 100).toFixed(2),
    }))
    .sort((a, b) => Number(b.forecast) - Number(a.forecast))
}

export function mockDashboard(date_from: string, date_to: string, today = new Date()): FinanceDashboard {
  const from = parse(date_from)
  const to = parse(date_to)
  const r = rng([...(date_from + date_to)].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) % 2147483646 || 1)
  const { bucket, list } = buckets(from, to)

  const series: FinanceSeriesPoint[] = list.map((b) => {
    const weekend = bucket === 'day' && (b.start.getDay() === 0 || b.start.getDay() === 6)
    const inF = weekend ? 0 : r() < 0.55 ? (700 + r() * 4600) * b.scale * 0.7 : 0
    const outF = weekend ? 0 : r() < 0.6 ? (200 + r() * 2300) * b.scale * 0.7 : 0
    const past = b.start < today
    return {
      period_start: iso(b.start), label: b.label,
      income_forecast: m(inF), income_actual: m(past ? inF * (0.75 + r() * 0.3) : 0),
      expense_forecast: m(outF), expense_actual: m(past ? outF * (0.85 + r() * 0.2) : 0),
    }
  })

  const tot = (k: keyof FinanceSeriesPoint) => sum(series.map((s) => Number(s[k])))
  const cnt = (k: keyof FinanceSeriesPoint) => series.filter((s) => Number(s[k]) > 0).length
  const incF = tot('income_forecast'), incA = tot('income_actual')
  const expF = tot('expense_forecast'), expA = tot('expense_actual')
  const incB = incF * (1.25 + r() * 0.15), expB = expF * (0.95 + r() * 0.1)
  const span = Math.min(20, Math.round((to.getTime() - from.getTime()) / 864e5))

  return {
    date_from, date_to, bucket,
    income: {
      budgeted: m(incB), budgeted_count: 5 + Math.floor(r() * 6),
      forecast: m(incF), forecast_count: cnt('income_forecast'),
      actual: m(incA), actual_count: cnt('income_actual'),
      open_amount: m(incF - incA), open_count: cnt('income_forecast') - cnt('income_actual'),
    },
    expense: {
      budgeted: m(expB), budgeted_count: 3 + Math.floor(r() * 5),
      forecast: m(expF), forecast_count: cnt('expense_forecast'),
      actual: m(expA), actual_count: cnt('expense_actual'),
      open_amount: m(expF - expA), open_count: cnt('expense_forecast') - cnt('expense_actual'),
    },
    result: { budgeted: m(incB - expB), forecast: m(incF - expF), actual: m(incA - expA) },
    attention: {
      receivable_overdue_amount: '4870.40', receivable_overdue_count: 6,
      payable_overdue_amount: '12340.75', payable_overdue_count: 14,
      receivable_due_today_amount: '1250.00', receivable_due_today_count: 2,
      payable_due_today_amount: '389.90', payable_due_today_count: 1,
    },
    series,
    income_by_category: categories(r, ['Serviços', 'Contratos de suporte', 'Produtos'], incF, incA / (incF || 1)),
    expense_by_category: categories(r, ['Compras', 'Folha de pagamento', 'Impostos', 'Aluguel e utilidades'], expF, expA / (expF || 1)),
    upcoming_receivables: movements(r, 'in', 6, from, span, today),
    upcoming_payables: movements(r, 'out', 6, from, span, today),
    overdue_receivables: movements(rng(71), 'in', 5, new Date(today.getFullYear(), today.getMonth() - 1, 20), 24, today, true),
    overdue_payables: movements(rng(89), 'out', 5, new Date(today.getFullYear(), today.getMonth() - 2, 10), 60, today, true),
  }
}
