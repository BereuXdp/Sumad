import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { useAuth } from '../auth'
import { companies, suppliers } from '../resources/fake'
import type { Row } from '../resources/types'
import type { KindConfig } from './kinds'

export type Option = { value: string; label: string; meta?: Row }

export type Lookups = {
  parties: Option[]
  categories: Option[]
  costCenters: Option[]
  accounts: Option[]
  taxCodes: Option[]
}

const EMPTY: Lookups = { parties: [], categories: [], costCenters: [], accounts: [], taxCodes: [] }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const results = (d: any): Row[] => (Array.isArray(d) ? d : d?.results ?? [])

export function demoLookups(cfg: KindConfig): Lookups {
  const names = cfg.kind === 'receivable' ? companies : suppliers
  return {
    parties: names.map((n, i) => ({ value: `demo-party-${i}`, label: n })),
    categories: (cfg.kind === 'receivable' ? ['Serviços', 'Contratos de suporte', 'Produtos', 'Hardware'] : ['Compras', 'Folha de pagamento', 'Impostos', 'Aluguel e utilidades', 'Despesas fixas'])
      .map((n, i) => ({ value: `demo-cat-${i}`, label: n })),
    costCenters: ['Administrativo', 'Técnico', 'Comercial'].map((n, i) => ({ value: `demo-cc-${i}`, label: n })),
    accounts: [
      { value: 'demo-acc-0', label: 'Banco Inter (padrão)', meta: { provider: 'inter', is_default: true } },
      { value: 'demo-acc-1', label: 'Efí', meta: { provider: 'efi' } },
      { value: 'demo-acc-2', label: 'Conta PJ Manual', meta: { provider: 'manual' } },
    ],
    taxCodes: [{ value: '010701', label: '01.07.01 — Suporte técnico em informática' }, { value: '140101', label: '14.01.01 — Manutenção de equipamentos' }],
  }
}

// Mesmas consultas que o SUMAD atual faz ao abrir o formulário de receita/despesa.
export function useLookups(cfg: KindConfig) {
  const { mode } = useAuth()
  const [data, setData] = useState<Lookups>(EMPTY)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    setLoading(true)
    if (mode === 'demo') {
      setData(demoLookups(cfg))
      setLoading(false)
      return
    }
    const all = { page_size: 1000 }
    const get = (path: string, query: Record<string, string | number> = {}) =>
      api<unknown>(path, { query: { ...all, ...query } }).then(results).catch(() => [] as Row[])
    Promise.all([
      get(cfg.partyEndpoint, cfg.kind === 'receivable' ? { status: 'active' } : { is_active: 'true' }),
      get('/payables/categories/', { status: 'active' }),
      get('/payables/cost-centers/', { status: 'active' }),
      get('/treasury/accounts/'),
      cfg.kind === 'receivable' ? get('/fiscal/tax-codes/', { status: 'active', selector: 'true' }) : Promise.resolve([]),
    ]).then(([parties, cats, ccs, accs, taxes]) => {
      if (!alive) return
      setData({
        parties: parties.map((p) => ({ value: p.id, label: p.trade_name || p.name || p.legal_name, meta: p })),
        categories: cats.map((c) => ({ value: c.id, label: c.parent_name ? `${c.parent_name} › ${c.name}` : c.name })),
        costCenters: ccs.map((c) => ({ value: c.id, label: c.code ? `${c.code} · ${c.name}` : c.name })),
        accounts: accs.filter((a) => a.is_active !== false).map((a) => ({ value: a.id, label: a.is_default ? `${a.name} (padrão)` : a.name, meta: a })),
        taxCodes: taxes.map((t) => ({ value: t.code, label: `${t.formatted_code || t.code} — ${t.name}` })),
      })
      setLoading(false)
    })
    return () => { alive = false }
  }, [mode, cfg])

  return { ...data, loading }
}
