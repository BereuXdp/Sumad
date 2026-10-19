import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, CalendarDays, Lock } from 'lucide-react'
import { useAuth } from '../../auth'
import { ApiError } from '../../api/client'
import { PageHeader } from '../../components/PageHeader'
import { Field, SubmitButton, Toggle, useToast } from '../../components/ui'
import { ease } from '../../components/Card'
import { money } from '../../format'
import { financeApi } from '../../finance/api'
import { KINDS, PAYMENT_METHODS, type FinanceKind } from '../../finance/kinds'
import { monthlyDates, parseBRL, splitInstallments, toApi, toInput, today } from '../../finance/money'
import { useLookups, type Option } from '../../finance/useLookups'
import type { Row } from '../../resources/types'

type Form = {
  party: string
  description: string
  category: string
  cost_center: string
  document_number: string
  issue_date: string
  competence_date: string
  first_due_date: string
  total: string
  installments: number
  customDates: boolean
  dates: string[]
  payment_method: string
  bank_account: string
  generate_nfse: boolean
  nfse_service_code: string
  notes: string
}

type Errors = Partial<Record<keyof Form | 'form', string>>

const blank = (): Form => ({
  party: '', description: '', category: '', cost_center: '', document_number: '',
  issue_date: today(), competence_date: today(), first_due_date: today(),
  total: '', installments: 1, customDates: false, dates: [],
  payment_method: 'PIX', bank_account: '', generate_nfse: false, nfse_service_code: '', notes: '',
})

// Campos da API → campos do formulário, para mostrar o erro no lugar certo.
const API_FIELD: Record<string, keyof Form> = {
  customer: 'party', supplier: 'party', description: 'description', category: 'category', cost_center: 'cost_center',
  document_number: 'document_number', issue_date: 'issue_date', competence_date: 'competence_date', first_due_date: 'first_due_date',
  total_amount: 'total', installment_count: 'installments', custom_due_dates: 'dates', payment_method: 'payment_method',
  bank_account: 'bank_account', nfse_service_code: 'nfse_service_code', notes: 'notes',
}

function Select({ id, value, onChange, options, placeholder, disabled }: {
  id: string; value: string; onChange: (v: string) => void; options: Option[]; placeholder: string; disabled?: boolean
}) {
  return (
    <select id={id} className="in" value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
      <option value="">{placeholder}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  )
}

function Section({ title, children, icon }: { title: string; children: ReactNode; icon?: ReactNode }) {
  return (
    <motion.section className="card form-sec" variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease } } }}>
      <h2 className="card__title">{icon}{title}</h2>
      <div className="form-grid">{children}</div>
    </motion.section>
  )
}

export function FinanceForm({ kind }: { kind: FinanceKind }) {
  const cfg = KINDS[kind]
  const { id } = useParams()
  const editing = !!id
  const { mode } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const lookups = useLookups(cfg)
  const fin = useMemo(() => financeApi(cfg, mode), [cfg, mode])

  const [f, setF] = useState<Form>(blank)
  const [original, setOriginal] = useState<Row | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((s) => ({ ...s, [k]: v }))
    setErrors((e) => ({ ...e, [k]: undefined, form: undefined }))
  }

  // Edição: carrega o título e preenche o formulário.
  useEffect(() => {
    if (!id) return
    fin.get(id).then((r) => {
      setOriginal(r)
      setF({
        ...blank(),
        party: r[cfg.partyField] ?? '', description: r.description ?? '', category: r.category ?? '', cost_center: r.cost_center ?? '',
        document_number: r.document_number ?? '', issue_date: r.issue_date ?? today(), competence_date: r.competence_date ?? today(),
        first_due_date: r.first_due_date ?? r.installments?.[0]?.due_date ?? today(), total: toInput(r.total_amount),
        installments: r.installment_count ?? r.installments?.length ?? 1, payment_method: r.payment_method ?? 'PIX',
        bank_account: r.bank_account ?? '', generate_nfse: !!r.generate_nfse, nfse_service_code: r.nfse_service_code ?? '', notes: r.notes ?? '',
      })
    }).catch((e: Error) => setLoadError(e.message))
  }, [id, fin, cfg])

  // Cadastro inativo não vem nas listas de seleção; mantém o valor atual visível na edição.
  const withCurrent = (opts: Option[], value: string, name?: string) =>
    value && !opts.some((o) => o.value === value) ? [{ value, label: name || 'Registro atual' }, ...opts] : opts
  const partyOpts = withCurrent(lookups.parties, f.party, original?.[cfg.partyNameField])
  const categoryOpts = withCurrent(lookups.categories, f.category, original?.category_name)
  const costCenterOpts = withCurrent(lookups.costCenters, f.cost_center, original?.cost_center_name)
  const accountOpts = withCurrent(lookups.accounts, f.bank_account, original?.bank_account_name)

  const total = parseBRL(f.total)
  const parts = splitInstallments(total, f.installments)
  const autoDates = monthlyDates(f.first_due_date, f.installments)
  const dates = f.customDates ? autoDates.map((d, i) => f.dates[i] || d) : autoDates
  const lockedValues = editing && original && (original.status !== 'DRAFT' || Number(original[cfg.settle.totalField] ?? 0) > 0)

  function validate(): Errors {
    const e: Errors = {}
    if (kind === 'receivable' && !f.party) e.party = `Selecione o ${cfg.partyLabel.toLowerCase()}.`
    if (!f.description.trim()) e.description = 'Informe a descrição.'
    if (!f.category) e.category = 'Selecione a categoria.'
    if (!f.issue_date) e.issue_date = 'Informe a emissão.'
    if (!f.competence_date) e.competence_date = 'Informe a competência.'
    if (!editing) {
      if (!(total > 0)) e.total = 'Informe um valor maior que zero.'
      if (!f.first_due_date) e.first_due_date = 'Informe o primeiro vencimento.'
      if (f.installments < 1 || f.installments > 120) e.installments = 'Entre 1 e 120 parcelas.'
      if (f.customDates && dates.some((d, i) => i > 0 && d < dates[i - 1])) e.dates = 'As datas precisam estar em ordem.'
    }
    if (kind === 'receivable' && f.generate_nfse && !f.nfse_service_code) e.nfse_service_code = 'Selecione o código de tributação.'
    return e
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault()
    const e = validate()
    if (Object.keys(e).length) {
      setErrors(e)
      document.querySelector('.f--error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }

    const body: Row = {
      [cfg.partyField]: f.party || null,
      description: f.description.trim(),
      category: f.category,
      cost_center: f.cost_center || null,
      document_number: f.document_number.trim(),
      issue_date: f.issue_date,
      competence_date: f.competence_date,
      notes: f.notes,
    }
    if (kind === 'receivable') {
      Object.assign(body, {
        payment_method: f.payment_method, bank_account: f.bank_account || null,
        generate_nfse: f.generate_nfse, nfse_service_code: f.generate_nfse ? f.nfse_service_code : '',
      })
    }
    if (!editing) {
      Object.assign(body, { total_amount: toApi(total), installment_count: f.installments, first_due_date: f.first_due_date })
      if (f.customDates) body.custom_due_dates = dates
    }
    const label = (opts: Option[], v: string) => opts.find((o) => o.value === v)?.label ?? ''
    const display: Row = {
      [cfg.partyNameField]: label(partyOpts, f.party), category_name: label(categoryOpts, f.category),
      cost_center_name: label(costCenterOpts, f.cost_center), bank_account_name: label(accountOpts, f.bank_account),
      payment_method_display: PAYMENT_METHODS[f.payment_method],
    }

    setBusy(true)
    try {
      const saved = editing ? await fin.update(id!, body, display) : await fin.create(body, display)
      toast('ok', editing ? `${cfg.singular} atualizada.` : `${cfg.singular} criada.`)
      navigate(`${cfg.basePath}/${saved.id}`)
    } catch (err) {
      if (err instanceof ApiError && err.data && typeof err.data === 'object') {
        const mapped: Errors = {}
        for (const [k, v] of Object.entries(err.data as Record<string, unknown>)) {
          const msg = Array.isArray(v) ? String(v[0]) : String(v)
          mapped[API_FIELD[k] ?? 'form'] = msg
        }
        setErrors(mapped)
        if (mapped.form || !Object.keys(mapped).length) toast('error', mapped.form ?? err.message)
      } else {
        toast('error', (err as Error).message)
      }
    } finally {
      setBusy(false)
    }
  }

  const back = editing ? `${cfg.basePath}/${id}` : cfg.basePath

  if (loadError) {
    return (
      <main className="main">
        <div className="card list-state list-state--error"><AlertTriangle size={22} /><p>{loadError}</p><Link className="link" to={cfg.basePath}>Voltar</Link></div>
      </main>
    )
  }

  return (
    <main className="main">
      <PageHeader
        group={`Financeiro › ${cfg.title}`}
        title={editing ? `Editar ${cfg.singular.toLowerCase()}` : cfg.newLabel}
        description={kind === 'receivable'
          ? 'Cadastre a receita com parcelas e vencimentos. PIX e boleto saem de cada parcela depois de salvar.'
          : 'Cadastre a despesa com parcelas e vencimentos. A baixa é feita em cada parcela depois de salvar.'}
        actions={<Link to={back} className="btn btn--ghost"><ArrowLeft size={16} /> <span>Voltar</span></Link>}
      />

      {editing && !original ? (
        <div className="form-layout"><div className="card skeleton" style={{ height: 520 }} /><div className="card skeleton" style={{ height: 320 }} /></div>
      ) : (
        <form className="form-layout" onSubmit={onSubmit} noValidate>
          <motion.div className="form-main" initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06 } } }}>
            <AnimatePresence>
              {errors.form && (
                <motion.div className="form-alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                  <AlertTriangle size={16} /> {errors.form}
                </motion.div>
              )}
            </AnimatePresence>

            <Section title="Identificação">
              <Field label={cfg.partyLabel} error={errors.party} span={2} required={kind === 'receivable'} hint={kind === 'payable' ? 'Opcional para despesas sem fornecedor (ex.: tarifas).' : undefined}>
                {(fid) => <Select id={fid} value={f.party} onChange={(v) => set('party', v)} options={partyOpts} placeholder={lookups.loading ? 'Carregando…' : 'Selecione'} />}
              </Field>
              <Field label="Descrição" error={errors.description} span={2} required>
                {(fid) => <input id={fid} className="in" value={f.description} onChange={(e) => set('description', e.target.value)} placeholder={kind === 'receivable' ? 'Ex.: Manutenção de rede' : 'Ex.: NF 10234 · Peças'} maxLength={255} />}
              </Field>
              <Field label="Categoria" error={errors.category} required>
                {(fid) => <Select id={fid} value={f.category} onChange={(v) => set('category', v)} options={categoryOpts} placeholder="Selecione" />}
              </Field>
              <Field label="Centro de custo" error={errors.cost_center}>
                {(fid) => <Select id={fid} value={f.cost_center} onChange={(v) => set('cost_center', v)} options={costCenterOpts} placeholder="Sem centro" />}
              </Field>
              <Field label="Documento" error={errors.document_number} hint="Número da nota, contrato ou referência.">
                {(fid) => <input id={fid} className="in" value={f.document_number} onChange={(e) => set('document_number', e.target.value)} />}
              </Field>
            </Section>

            <Section title="Datas" icon={<CalendarDays size={16} />}>
              <Field label="Emissão" error={errors.issue_date} required>
                {(fid) => <input id={fid} type="date" className="in" value={f.issue_date} onChange={(e) => set('issue_date', e.target.value)} />}
              </Field>
              <Field label="Competência" error={errors.competence_date} required>
                {(fid) => <input id={fid} type="date" className="in" value={f.competence_date} onChange={(e) => set('competence_date', e.target.value)} />}
              </Field>
            </Section>

            <Section title="Valores e parcelas" icon={lockedValues ? <Lock size={15} /> : undefined}>
              {editing ? (
                <p className="form-note" style={{ gridColumn: '1 / -1' }}>
                  Valor e parcelas não mudam na edição. Para corrigir, cancele e crie {kind === 'receivable' ? 'uma nova receita' : 'uma nova despesa'}.
                </p>
              ) : (
                <>
                  <Field label="Valor total" error={errors.total} required>
                    {(fid) => (
                      <div className="in in--prefix">
                        <span>R$</span>
                        <input id={fid} inputMode="decimal" value={f.total} placeholder="0,00"
                          onChange={(e) => set('total', e.target.value.replace(/[^\d.,]/g, ''))}
                          onBlur={() => { const v = parseBRL(f.total); if (v > 0) set('total', toInput(v)) }} />
                      </div>
                    )}
                  </Field>
                  <Field label="Parcelas" error={errors.installments} required>
                    {(fid) => (
                      <div className="stepper">
                        <button type="button" onClick={() => set('installments', Math.max(1, f.installments - 1))} aria-label="Menos uma parcela">−</button>
                        <input id={fid} type="number" min={1} max={120} value={f.installments} onChange={(e) => set('installments', Math.max(1, Math.min(120, Number(e.target.value) || 1)))} />
                        <button type="button" onClick={() => set('installments', Math.min(120, f.installments + 1))} aria-label="Mais uma parcela">+</button>
                      </div>
                    )}
                  </Field>
                  <Field label="Primeiro vencimento" error={errors.first_due_date} required>
                    {(fid) => <input id={fid} type="date" className="in" value={f.first_due_date} onChange={(e) => set('first_due_date', e.target.value)} />}
                  </Field>
                  <div className="f f--inline">
                    <Toggle checked={f.customDates} onChange={(v) => setF((s) => ({ ...s, customDates: v, dates: v ? autoDates : [] }))} label="Datas personalizadas" />
                  </div>
                  <AnimatePresence>
                    {f.customDates && (
                      <motion.div className="custom-dates" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                        {dates.map((d, i) => (
                          <label key={i}>
                            <span>{i + 1}/{dates.length}</span>
                            <input type="date" className="in" value={d} onChange={(e) => {
                              const next = [...dates]; next[i] = e.target.value; set('dates', next)
                            }} />
                          </label>
                        ))}
                        {errors.dates && <small className="f__err">{errors.dates}</small>}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              )}
            </Section>

            {kind === 'receivable' && (
              <Section title="Recebimento">
                <Field label="Forma de pagamento" error={errors.payment_method}>
                  {(fid) => <Select id={fid} value={f.payment_method} onChange={(v) => set('payment_method', v)} options={Object.entries(PAYMENT_METHODS).map(([value, label]) => ({ value, label }))} placeholder="Selecione" />}
                </Field>
                <Field label="Banco / tesouraria" error={errors.bank_account}>
                  {(fid) => <Select id={fid} value={f.bank_account} onChange={(v) => set('bank_account', v)} options={accountOpts} placeholder="Usar banco padrão" />}
                </Field>
                <div className="f f--inline" style={{ gridColumn: '1 / -1' }}>
                  <Toggle checked={f.generate_nfse} onChange={(v) => set('generate_nfse', v)} label="Enfileirar NFS-e ao salvar" />
                </div>
                <AnimatePresence>
                  {f.generate_nfse && (
                    <motion.div style={{ gridColumn: '1 / -1' }} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                      <Field label="Código de tributação nacional NFS-e" error={errors.nfse_service_code} required>
                        {(fid) => <Select id={fid} value={f.nfse_service_code} onChange={(v) => set('nfse_service_code', v)} options={lookups.taxCodes} placeholder="Selecione o código" />}
                      </Field>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Section>
            )}

            <Section title="Informações adicionais">
              <Field label="Observações" error={errors.notes} span={2}>
                {(fid) => <textarea id={fid} className="in" rows={3} value={f.notes} onChange={(e) => set('notes', e.target.value)} />}
              </Field>
            </Section>
          </motion.div>

          <motion.aside className="form-side" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease, delay: 0.15 }}>
            <div className="card">
              <p className="eyebrow">Prévia</p>
              <div className="preview-total">
                <span>Valor total</span>
                <b>{money(editing ? Number(original?.total_amount ?? 0) : total > 0 ? total : 0)}</b>
              </div>
              {editing ? (
                <ul className="preview-list">
                  {(original?.installments ?? []).map((i: Row) => (
                    <li key={i.id}><span>{i.installment_number}/{i.total_installments}</span><span>{i.due_date?.split('-').reverse().join('/')}</span><b>{money(Number(i.original_amount))}</b></li>
                  ))}
                </ul>
              ) : (
                <ul className="preview-list">
                  <AnimatePresence initial={false}>
                    {(parts.length ? parts : [0]).map((a, i) => (
                      <motion.li key={i} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} transition={{ duration: 0.2 }}>
                        <span>{i + 1}/{Math.max(1, parts.length)}</span>
                        <span>{(dates[i] ?? f.first_due_date)?.split('-').reverse().join('/')}</span>
                        <b>{money(a)}</b>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
              <div className="form-side__actions">
                <SubmitButton busy={busy} type="submit" className="btn btn--primary">{editing ? 'Salvar alterações' : `Salvar ${cfg.singular.toLowerCase()}`}</SubmitButton>
                <Link to={back} className="btn btn--ghost">Cancelar</Link>
              </div>
              {mode === 'demo' && <p className="form-note">Modo demonstração: nada é enviado ao SUMAD.</p>}
            </div>
          </motion.aside>
        </form>
      )}
    </main>
  )
}
