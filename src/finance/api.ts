import { api } from '../api/client'
import { demoDb, demoId } from '../api/demoDb'
import { pages } from '../resources/registry'
import type { Row } from '../resources/types'
import type { KindConfig } from './kinds'
import { isoDate, monthlyDates, splitInstallments, toApi } from './money'
import { demoLookups } from './useLookups'

export type FinanceApi = {
  get: (id: string) => Promise<Row>
  /** `display` traz nomes para exibir (cliente, categoria...): só o modo demo usa, a API resolve sozinha. */
  create: (body: Row, display?: Row) => Promise<Row>
  update: (id: string, body: Row, display?: Row) => Promise<Row>
  cancel: (id: string) => Promise<Row>
  settle: (installmentId: string, body: Row) => Promise<Row>
  reverse: (entryId: string, reason: string) => Promise<Row>
  charge: (installmentId: string, provider: string, kind: string) => Promise<Row>
}

export function financeApi(cfg: KindConfig, mode: 'api' | 'demo'): FinanceApi {
  if (mode === 'demo') return demoFinance(cfg)
  const item = (id: string) => `${cfg.endpoint}${id}/`
  return {
    get: (id) => api<Row>(item(id)),
    create: (body) => api<Row>(cfg.endpoint, { method: 'POST', body }),
    update: (id, body) => api<Row>(item(id), { method: 'PATCH', body }),
    cancel: (id) => api<Row>(`${item(id)}cancel/`, { method: 'POST', body: {} }),
    settle: (iid, body) => api<Row>(cfg.settle.endpoint(iid), { method: 'POST', body }),
    reverse: (eid, reason) => api<Row>(cfg.settle.reverseEndpoint(eid), { method: 'POST', body: { reversal_reason: reason } }),
    charge: (iid, provider, kind) => api<Row>(`/receivables/installments/${iid}/charge/`, { method: 'POST', body: { provider, kind } }),
  }
}

// ---------------- modo demonstração ----------------

const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 350))
const fail = (msg: string) => Promise.reject(new Error(msg))
const nowIso = () => new Date().toISOString()
const todayIso = () => isoDate(new Date())

function seedFor(cfg: KindConfig) {
  const source = pages.flatMap((p) => p.sources).find((s) => s.endpoint === cfg.endpoint)
  return () => (source ? Array.from({ length: source.mockCount ?? 47 }, (_, i) => source.mock(i)) : [])
}

function instStatus(due: string, outstanding: number, paid: number, cancelled: boolean) {
  if (cancelled) return 'CANCELLED'
  if (outstanding <= 0.004) return 'PAID'
  if (paid > 0) return 'PARTIALLY_PAID'
  const t = todayIso()
  return due < t ? 'OVERDUE' : due === t ? 'DUE_TODAY' : 'PENDING'
}

const INST_LABEL: Record<string, string> = {
  PENDING: 'Pendente', DUE_TODAY: 'Vence hoje', OVERDUE: 'Vencida', PARTIALLY_PAID: 'Parcial', PAID: 'Paga', CANCELLED: 'Cancelada',
}

// Linha da lista fictícia → registro completo, com parcelas e baixas coerentes com o status.
function enrich(cfg: KindConfig, row: Row): Row {
  if (Array.isArray(row.installments)) return row
  const total = Number(row.total_amount)
  const n = Number(row.installment_count) || 1
  const parts = splitInstallments(total, n)
  const dates = monthlyDates(row.first_due_date || todayIso(), n)
  let toSettle = total - Number(row.outstanding_amount ?? total)
  const cancelled = row.status === 'CANCELLED'
  const installments = parts.map((amount, i) => {
    const paid = Math.min(amount, Math.max(0, toSettle))
    toSettle -= paid
    const st = instStatus(dates[i], amount - paid, paid, cancelled)
    const entries = paid > 0 ? [{
      id: `${row.id}-e${i}`, receipt_id: `${row.id}-e${i}`, payment_id: `${row.id}-e${i}`,
      [cfg.settle.dateField]: `${dates[i]}T14:00:00-03:00`, amount: toApi(paid), interest_amount: '0.00', penalty_amount: '0.00', discount_amount: '0.00',
      payment_method: 'PIX', payment_method_display: 'PIX', bank_account_name: 'Banco Inter', reference: '', notes: '', reversed_at: null, reversal_reason: '',
    }] : []
    return {
      id: `${row.id}-i${i}`, installment_number: i + 1, total_installments: n, due_date: dates[i],
      original_amount: toApi(amount), interest_amount: '0.00', penalty_amount: '0.00', discount_amount: '0.00',
      paid_amount: toApi(paid), outstanding_amount: toApi(amount - paid), status: st, status_display: INST_LABEL[st],
      [cfg.settle.listKey]: entries, charges: [],
    }
  })
  const lk = demoLookups(cfg)
  const idOf = (opts: { value: string; label: string }[], label?: string) => opts.find((o) => o.label === label)?.value ?? ''
  const categoryName = row.category_name ?? (cfg.kind === 'receivable' ? 'Serviços' : 'Compras')
  return recompute(cfg, {
    ...row,
    [cfg.partyField]: row[cfg.partyField] ?? idOf(lk.parties, row[cfg.partyNameField]),
    category: row.category ?? idOf(lk.categories, categoryName),
    issue_date: row.issue_date ?? row.first_due_date, competence_date: row.competence_date ?? row.first_due_date,
    category_name: categoryName, cost_center_name: row.cost_center_name ?? '',
    payment_method_display: row.payment_method_display ?? 'PIX', bank_account_name: row.bank_account_name ?? 'Banco Inter',
    notes: row.notes ?? '', nfse_issues: [], installments,
    created_by_name: 'Demo', updated_by_name: 'Demo', created_at: `${row.first_due_date}T09:00:00-03:00`, updated_at: `${row.first_due_date}T09:00:00-03:00`,
  })
}

// Recalcula totais e status do título a partir das parcelas.
function recompute(cfg: KindConfig, row: Row): Row {
  const inst: Row[] = row.installments
  const paid = inst.reduce((s, i) => s + Number(i.paid_amount), 0)
  const outstanding = inst.reduce((s, i) => s + (i.status === 'CANCELLED' ? 0 : Number(i.outstanding_amount)), 0)
  const status = row.status === 'CANCELLED' || row.status === 'DRAFT' ? row.status
    : outstanding <= 0.004 ? 'PAID' : paid > 0 ? 'PARTIALLY_PAID' : 'PENDING'
  const labels: Record<string, string> = cfg.kind === 'receivable'
    ? { DRAFT: 'Rascunho', PENDING: 'Pendente', PARTIALLY_PAID: 'Recebido parcial', PAID: 'Recebida', CANCELLED: 'Cancelada' }
    : { DRAFT: 'Rascunho', PENDING: 'Pendente', PARTIALLY_PAID: 'Pago parcial', PAID: 'Paga', CANCELLED: 'Cancelada' }
  return {
    ...row, status, status_display: labels[status],
    [cfg.settle.totalField]: paid, outstanding_amount: outstanding, installment_count: inst.length,
    first_due_date: inst[0]?.due_date ?? row.first_due_date,
    [cfg.settle.listKey]: inst.flatMap((i) => i[cfg.settle.listKey] ?? []),
  }
}

function demoFinance(cfg: KindConfig): FinanceApi {
  const ep = cfg.endpoint
  const seed = seedFor(cfg)
  const load = (id: string) => {
    const row = demoDb.get(ep, id, seed)
    if (!row) throw new Error('Registro não encontrado no modo demonstração.')
    const full = enrich(cfg, row)
    demoDb.update(ep, full)
    return full
  }
  const findInstallment = (iid: string) => {
    for (const r of demoDb.all(ep, seed)) {
      const full = enrich(cfg, r)
      const inst = full.installments.find((i: Row) => i.id === iid)
      if (inst) return { row: full, inst }
    }
    throw new Error('Parcela não encontrada.')
  }

  return {
    get: async (id) => wait(load(id)),

    create: async (body, display) => {
      if (!body.description) return fail('Informe a descrição.')
      const id = demoId()
      const n = Number(body.installment_count) || 1
      const parts = splitInstallments(Number(body.total_amount), n)
      const dates: string[] = body.custom_due_dates?.length ? body.custom_due_dates : monthlyDates(body.first_due_date, n)
      const row: Row = {
        ...body, ...display, id, origin: 'MANUAL', origin_display: 'Manual', status: body.status ?? 'PENDING',
        installments: parts.map((a, i) => {
          const st = instStatus(dates[i], a, 0, false)
          return {
            id: `${id}-i${i}`, installment_number: i + 1, total_installments: n, due_date: dates[i], original_amount: toApi(a),
            interest_amount: '0.00', penalty_amount: '0.00', discount_amount: '0.00', paid_amount: '0.00', outstanding_amount: toApi(a),
            status: st, status_display: INST_LABEL[st], [cfg.settle.listKey]: [], charges: [],
          }
        }),
        nfse_issues: [], created_by_name: 'Você (demo)', updated_by_name: 'Você (demo)', created_at: nowIso(), updated_at: nowIso(),
      }
      return wait(demoDb.insert(ep, recompute(cfg, row)))
    },

    update: async (id, body, display) => {
      const cur = load(id)
      return wait(demoDb.update(ep, recompute(cfg, { ...cur, ...body, ...display, updated_by_name: 'Você (demo)', updated_at: nowIso() })))
    },

    cancel: async (id) => {
      const cur = load(id)
      if ((cur[cfg.settle.listKey] as Row[]).some((e) => !e.reversed_at)) return fail('Estorne as baixas antes de cancelar.')
      const installments = cur.installments.map((i: Row) => ({ ...i, status: 'CANCELLED', status_display: 'Cancelada' }))
      return wait(demoDb.update(ep, recompute(cfg, { ...cur, status: 'CANCELLED', installments, updated_at: nowIso() })))
    },

    settle: async (iid, body) => {
      const { row, inst } = findInstallment(iid)
      const amount = Number(body.amount)
      if (!(amount > 0)) return fail('Informe um valor maior que zero.')
      if (amount > Number(inst.outstanding_amount) + 0.004) return fail('O valor é maior que o saldo da parcela.')
      const entry = {
        id: demoId(), ...body, payment_method_display: body.payment_method, bank_account_name: body.bank_account_name ?? 'Banco Inter',
        reversed_at: null, reversal_reason: '',
      }
      const installments = row.installments.map((i: Row) => {
        if (i.id !== iid) return i
        const paid = Number(i.paid_amount) + amount
        const out = Number(i.original_amount) - paid
        const st = instStatus(i.due_date, out, paid, false)
        return { ...i, paid_amount: toApi(paid), outstanding_amount: toApi(out), status: st, status_display: INST_LABEL[st], [cfg.settle.listKey]: [...i[cfg.settle.listKey], entry] }
      })
      demoDb.update(ep, recompute(cfg, { ...row, installments, updated_at: nowIso() }))
      return wait(entry)
    },

    reverse: async (eid, reason) => {
      for (const r of demoDb.all(ep, seed)) {
        const full = enrich(cfg, r)
        const inst = full.installments.find((i: Row) => (i[cfg.settle.listKey] as Row[]).some((e) => e.id === eid))
        if (!inst) continue
        const entry = (inst[cfg.settle.listKey] as Row[]).find((e) => e.id === eid)!
        if (entry.reversed_at) return fail('Esta baixa já foi estornada.')
        const installments = full.installments.map((i: Row) => {
          if (i.id !== inst.id) return i
          const paid = Number(i.paid_amount) - Number(entry.amount)
          const out = Number(i.original_amount) - paid
          const st = instStatus(i.due_date, out, paid, false)
          return {
            ...i, paid_amount: toApi(paid), outstanding_amount: toApi(out), status: st, status_display: INST_LABEL[st],
            [cfg.settle.listKey]: (i[cfg.settle.listKey] as Row[]).map((e) => (e.id === eid ? { ...e, reversed_at: nowIso(), reversal_reason: reason } : e)),
          }
        })
        demoDb.update(ep, recompute(cfg, { ...full, installments, updated_at: nowIso() }))
        return wait({ ...entry, reversed_at: nowIso(), reversal_reason: reason })
      }
      return fail('Baixa não encontrada.')
    },

    charge: async (iid, provider, kind) => {
      const { row, inst } = findInstallment(iid)
      const charge = {
        id: demoId(), provider, provider_display: provider === 'inter' ? 'Banco Inter' : 'Efí', kind, kind_display: kind === 'pix' ? 'PIX' : 'Boleto',
        status: 'open', status_display: 'Em aberto', amount: inst.outstanding_amount, due_date: inst.due_date,
        pix_copy_paste: kind === 'pix' ? '00020126580014BR.GOV.BCB.PIX0136demo-pix-copia-e-cola-ficticio5204000053039865802BR5925EMPRESA DEMO6009FORTALEZA62070503***6304ABCD' : '',
        digitable_line: kind === 'boleto' ? '00190.00009 01234.567890 12345.678901 1 99990000012345' : '',
        pdf_url: '', payment_url: '', last_error: '', created_at: nowIso(),
      }
      const installments = row.installments.map((i: Row) => (i.id === iid ? { ...i, charges: [...(i.charges ?? []), charge] } : i))
      demoDb.update(ep, { ...row, installments })
      return wait(charge)
    },
  }
}
