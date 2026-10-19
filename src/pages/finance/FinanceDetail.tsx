import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, Ban, Barcode, FileText, HandCoins, History, Pencil, QrCode, RotateCcw } from 'lucide-react'
import { useAuth } from '../../auth'
import { PageHeader } from '../../components/PageHeader'
import { cardVariants, ease, gridVariants } from '../../components/Card'
import { StatusBadge } from '../../components/StatusBadge'
import { useToast } from '../../components/ui'
import { fmtDate, fmtDateTime, fmtMoney } from '../../format'
import { financeApi } from '../../finance/api'
import { EDITABLE_STATUS, KINDS, OPEN_INSTALLMENT, type FinanceKind } from '../../finance/kinds'
import { useLookups } from '../../finance/useLookups'
import type { Row } from '../../resources/types'
import { CancelModal, ChargeModal, ReverseModal, SettleModal } from './FinanceModals'

function KV({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="dkv">
      <span>{label}</span>
      <b>{children || <span className="muted">—</span>}</b>
    </div>
  )
}

export function FinanceDetail({ kind }: { kind: FinanceKind }) {
  const cfg = KINDS[kind]
  const { id } = useParams()
  const { mode, can } = useAuth()
  const toast = useToast()
  const fin = useMemo(() => financeApi(cfg, mode), [cfg, mode])
  const lookups = useLookups(cfg)
  const canManage = can(cfg.managePerm)

  const [row, setRow] = useState<Row | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [settling, setSettling] = useState<Row | null>(null)
  const [charging, setCharging] = useState<Row | null>(null)
  const [reversing, setReversing] = useState<Row | null>(null)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelBusy, setCancelBusy] = useState(false)

  const load = useCallback(() => {
    fin.get(id!).then(setRow).catch((e: Error) => setError(e.message))
  }, [fin, id])
  useEffect(load, [load])

  const after = () => {
    setSettling(null)
    setReversing(null)
    load()
  }

  async function cancel() {
    setCancelBusy(true)
    try {
      setRow(await fin.cancel(id!))
      toast('ok', `${cfg.singular} cancelada.`)
      setCancelOpen(false)
    } catch (e) {
      toast('error', (e as Error).message)
    } finally {
      setCancelBusy(false)
    }
  }

  if (error) {
    return (
      <main className="main">
        <div className="card list-state list-state--error" style={{ marginTop: 40 }}>
          <AlertTriangle size={24} /><p>{error}</p>
          <Link className="link" to={cfg.basePath}><ArrowLeft size={14} /> Voltar para {cfg.title}</Link>
        </div>
      </main>
    )
  }

  if (!row) {
    return (
      <main className="main">
        <div className="grid" style={{ marginTop: 96 }}>
          {[12, 8, 4].map((s, i) => <div key={i} className={`card skeleton span-${s}`} style={{ height: i === 0 ? 180 : 360 }} />)}
        </div>
      </main>
    )
  }

  const installments: Row[] = row.installments ?? []
  const entries: Row[] = installments
    .flatMap((i) => (i[cfg.settle.listKey] ?? []).map((e: Row) => ({ ...e, _inst: i })))
    .sort((a, b) => String(b[cfg.settle.dateField]).localeCompare(String(a[cfg.settle.dateField])))
  const total = Number(row.total_amount)
  const settled = Number(row[cfg.settle.totalField] ?? 0)
  const pct = total > 0 ? Math.min(100, (settled / total) * 100) : 0
  const cancelled = row.status === 'CANCELLED'
  const editable = canManage && EDITABLE_STATUS.has(row.status)
  const cancellable = canManage && !cancelled && row.status !== 'PAID'
  const source = row.source_quote_title ? `Orçamento · ${row.source_quote_title}` : row.source_contract_title ? `Contrato · ${row.source_contract_title}` : row.origin_display

  return (
    <main className="main">
      <PageHeader
        group={`Financeiro › ${cfg.title}`}
        title={row.description || cfg.singular}
        description={[row[cfg.partyNameField] || row.employee_name, row.document_number && `Doc. ${row.document_number}`].filter(Boolean).join(' · ') || cfg.singular}
        actions={<>
          <Link to={cfg.basePath} className="btn btn--ghost"><ArrowLeft size={16} /> <span>Voltar</span></Link>
          {cancellable && <button className="btn btn--ghost btn--danger-text" onClick={() => setCancelOpen(true)}><Ban size={16} /> <span>Cancelar</span></button>}
          {editable && <Link to={`${cfg.basePath}/${row.id}/editar`} className="btn btn--primary"><Pencil size={16} /> <span>Editar</span></Link>}
        </>}
      />

      <motion.div className="grid" variants={gridVariants} initial="hidden" animate="show">
        {/* Resumo */}
        <motion.section className="card span-12 fin-hero" variants={cardVariants}>
          <div className="fin-hero__status">
            <StatusBadge value={row.status} label={row.status_display} />
            <span className="muted">{source}</span>
          </div>
          <div className="fin-hero__numbers">
            <div><span>Valor total</span><b>{fmtMoney(total)}</b></div>
            <div><span>{cfg.settle.totalLabel}</span><b className="pos">{fmtMoney(settled)}</b></div>
            <div><span>Saldo</span><b className={Number(row.outstanding_amount) > 0 && !cancelled ? '' : 'muted'}>{fmtMoney(row.outstanding_amount)}</b></div>
          </div>
          <div className="fin-hero__bar" aria-label={`${Math.round(pct)}% quitado`}>
            <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease, delay: 0.3 }} />
          </div>
        </motion.section>

        {/* Parcelas */}
        <motion.section className="card span-8" variants={cardVariants}>
          <header className="card__head">
            <div>
              <h2 className="card__title">Parcelas</h2>
              <p className="card__sub">{kind === 'receivable' ? 'Emita PIX ou boleto e registre o recebimento.' : 'Registre o pagamento de cada parcela.'}</p>
            </div>
          </header>
          <ul className="inst-cards">
            {installments.map((i, idx) => {
              const open = OPEN_INSTALLMENT.has(i.status) && !cancelled
              const charges: Row[] = i.charges ?? []
              return (
                <motion.li
                  key={i.id}
                  className={`inst-card ${open ? '' : 'is-closed'}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + idx * 0.05, duration: 0.35, ease }}
                >
                  <div className="inst-card__head">
                    <div>
                      <b>Parcela {i.installment_number}/{i.total_installments}</b>
                      <small>Vence em {fmtDate(i.due_date)}</small>
                    </div>
                    <StatusBadge value={i.status} label={i.status_display} />
                  </div>
                  <div className="inst-card__vals">
                    <KV label="Valor">{fmtMoney(i.original_amount)}</KV>
                    <KV label="Juros">{fmtMoney(i.interest_amount)}</KV>
                    <KV label="Multa">{fmtMoney(i.penalty_amount)}</KV>
                    <KV label="Desconto">{fmtMoney(i.discount_amount)}</KV>
                    <KV label={kind === 'receivable' ? 'Recebido' : 'Pago'}>{fmtMoney(i.paid_amount)}</KV>
                    <KV label="Saldo"><span className={Number(i.outstanding_amount) > 0 ? 'strong' : ''}>{fmtMoney(i.outstanding_amount)}</span></KV>
                  </div>
                  {charges.length > 0 && (
                    <div className="inst-card__charges">
                      {charges.map((c) => (
                        <span key={c.id} className="chip chip--plain">
                          {c.kind === 'pix' ? <QrCode size={12} /> : <Barcode size={12} />} {c.kind_display} {c.provider_display} · {c.status_display}
                          {(c.pdf_url || c.payment_url) && <a href={c.pdf_url || c.payment_url} target="_blank" rel="noreferrer" className="link"> abrir</a>}
                        </span>
                      ))}
                    </div>
                  )}
                  {open && canManage && (
                    <div className="inst-card__actions">
                      {kind === 'receivable' && (
                        <button className="btn btn--ghost btn--sm" onClick={() => setCharging(i)}><QrCode size={15} /> PIX / boleto</button>
                      )}
                      <motion.button className="btn btn--primary btn--sm" whileTap={{ scale: 0.96 }} onClick={() => setSettling(i)}>
                        <HandCoins size={15} /> {cfg.settle.verb}
                      </motion.button>
                    </div>
                  )}
                </motion.li>
              )
            })}
          </ul>
        </motion.section>

        {/* Dados */}
        <motion.section className="card span-4" variants={cardVariants}>
          <header className="card__head"><h2 className="card__title"><FileText size={16} style={{ verticalAlign: '-2px', marginRight: 8 }} />Dados</h2></header>
          <div className="dkv-list">
            <KV label={cfg.partyLabel}>{row[cfg.partyNameField] || row.employee_name}</KV>
            <KV label="Categoria">{row.category_name}</KV>
            <KV label="Centro de custo">{row.cost_center_name}</KV>
            <KV label="Origem">{row.origin_display}</KV>
            <KV label="Emissão">{fmtDate(row.issue_date)}</KV>
            <KV label="Competência">{fmtDate(row.competence_date)}</KV>
            <KV label="Documento">{row.document_number}</KV>
            {kind === 'receivable' && <KV label="Forma de pagamento">{row.payment_method_display}</KV>}
            {kind === 'receivable' && <KV label="Banco">{row.bank_account_name}</KV>}
            {kind === 'receivable' && <KV label="NFS-e">{row.generate_nfse ? `Sim · ${row.nfse_service_code}` : 'Não'}</KV>}
          </div>
          {row.notes && <p className="notes">{row.notes}</p>}
        </motion.section>

        {/* Baixas */}
        <motion.section className="card span-8" variants={cardVariants}>
          <header className="card__head">
            <div>
              <h2 className="card__title">{kind === 'receivable' ? 'Recebimentos' : 'Pagamentos'}</h2>
              <p className="card__sub">Lançamentos registrados, incluindo estornos.</p>
            </div>
          </header>
          {entries.length === 0 ? (
            <div className="list-state" style={{ padding: '24px 8px' }}>
              <HandCoins size={22} />
              <p>Nenhum {cfg.settle.past.toLowerCase()} registrado ainda.</p>
            </div>
          ) : (
            <ul className="entries">
              <AnimatePresence initial={false}>
                {entries.map((e) => (
                  <motion.li key={e.id} layout className={e.reversed_at ? 'is-reversed' : ''} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                    <span className={`entries__dot ${e.reversed_at ? 'neg' : 'pos'}`} />
                    <div className="entries__main">
                      <b>{fmtMoney(e.amount)} <small>· parcela {e._inst.installment_number}/{e._inst.total_installments}</small></b>
                      <small>
                        {fmtDateTime(e[cfg.settle.dateField])} · {e.payment_method_display}{e.bank_account_name ? ` · ${e.bank_account_name}` : ''}
                        {Number(e.interest_amount) > 0 && ` · juros ${fmtMoney(e.interest_amount)}`}
                        {Number(e.penalty_amount) > 0 && ` · multa ${fmtMoney(e.penalty_amount)}`}
                        {Number(e.discount_amount) > 0 && ` · desconto ${fmtMoney(e.discount_amount)}`}
                      </small>
                      {e.reversed_at && <small className="neg">Estornado em {fmtDateTime(e.reversed_at)}{e.reversal_reason ? ` · ${e.reversal_reason}` : ''}</small>}
                    </div>
                    {!e.reversed_at && canManage && (
                      <button className="btn btn--ghost btn--sm" onClick={() => setReversing(e)}><RotateCcw size={14} /> Estornar</button>
                    )}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </motion.section>

        {/* Auditoria */}
        <motion.section className="card span-4" variants={cardVariants}>
          <header className="card__head"><h2 className="card__title"><History size={16} style={{ verticalAlign: '-2px', marginRight: 8 }} />Auditoria</h2></header>
          <div className="dkv-list">
            <KV label="Criado por">{row.created_by_name}</KV>
            <KV label="Criado em">{fmtDateTime(row.created_at)}</KV>
            <KV label="Atualizado por">{row.updated_by_name}</KV>
            <KV label="Atualizado em">{fmtDateTime(row.updated_at)}</KV>
          </div>
        </motion.section>
      </motion.div>

      <SettleModal cfg={cfg} fin={fin} installment={settling} accounts={lookups.accounts} onClose={() => setSettling(null)} onDone={after} />
      <ReverseModal cfg={cfg} fin={fin} entry={reversing} onClose={() => setReversing(null)} onDone={after} />
      <ChargeModal fin={fin} installment={charging} accounts={lookups.accounts} onClose={() => setCharging(null)} onDone={load} />
      <CancelModal cfg={cfg} open={cancelOpen} onClose={() => setCancelOpen(false)} onConfirm={cancel} busy={cancelBusy} />
    </main>
  )
}
