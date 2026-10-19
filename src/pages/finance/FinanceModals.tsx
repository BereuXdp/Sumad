import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Barcode, Check, Copy, ExternalLink, QrCode } from 'lucide-react'
import { ApiError } from '../../api/client'
import { Field, Modal, SubmitButton, useToast } from '../../components/ui'
import { fmtMoney } from '../../format'
import { PAYMENT_METHODS, SETTLE_METHODS, type KindConfig } from '../../finance/kinds'
import { dateToDateTime, parseBRL, toApi, toInput, today } from '../../finance/money'
import type { FinanceApi } from '../../finance/api'
import type { Option } from '../../finance/useLookups'
import type { Row } from '../../resources/types'

const errMsg = (e: unknown) => {
  if (e instanceof ApiError && e.data && typeof e.data === 'object') {
    const first = Object.values(e.data as Record<string, unknown>)[0]
    if (Array.isArray(first)) return String(first[0])
  }
  return (e as Error).message
}

// ---------------- Receber / Pagar parcela ----------------

export function SettleModal({ cfg, fin, installment, accounts, onClose, onDone }: {
  cfg: KindConfig
  fin: FinanceApi
  installment: Row | null
  accounts: Option[]
  onClose: () => void
  onDone: () => void
}) {
  const toast = useToast()
  const [date, setDate] = useState(today())
  const [amount, setAmount] = useState('')
  const [interest, setInterest] = useState('')
  const [penalty, setPenalty] = useState('')
  const [discount, setDiscount] = useState('')
  const [method, setMethod] = useState('PIX')
  const [account, setAccount] = useState('')
  const [reference, setReference] = useState('')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!installment) return
    setDate(today())
    setAmount(toInput(installment.outstanding_amount))
    setInterest(''); setPenalty(''); setDiscount(''); setReference(''); setNotes(''); setError(null)
    setAccount(accounts.find((a) => a.meta?.is_default)?.value ?? '')
  }, [installment, accounts])

  const outstanding = Number(installment?.outstanding_amount ?? 0)
  const value = parseBRL(amount)
  const extra = (s: string) => (parseBRL(s) > 0 ? parseBRL(s) : 0)
  const net = (value > 0 ? value : 0) + extra(interest) + extra(penalty) - extra(discount)

  async function submit() {
    if (!(value > 0)) return setError('Informe um valor maior que zero.')
    if (value > outstanding + 0.004) return setError(`O valor passa do saldo da parcela (${fmtMoney(outstanding)}).`)
    if (!date) return setError('Informe a data.')
    setBusy(true)
    setError(null)
    try {
      await fin.settle(installment!.id, {
        [cfg.settle.dateField]: dateToDateTime(date),
        amount: toApi(value),
        interest_amount: toApi(extra(interest)),
        penalty_amount: toApi(extra(penalty)),
        discount_amount: toApi(extra(discount)),
        payment_method: method,
        bank_account: account || null,
        reference,
        notes,
      })
      toast('ok', `${cfg.settle.past} registrado.`)
      onDone()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={!!installment}
      onClose={onClose}
      title={`${cfg.settle.verb} parcela ${installment?.installment_number}/${installment?.total_installments}`}
      subtitle={<>Saldo da parcela: <b>{fmtMoney(outstanding)}</b></>}
      footer={<>
        <button className="btn btn--ghost" onClick={onClose}>Cancelar</button>
        <SubmitButton busy={busy} onClick={submit}>{cfg.settle.verb} {net > 0 ? fmtMoney(net) : ''}</SubmitButton>
      </>}
    >
      <div className="form-grid">
        <Field label="Data" required>{(id) => <input id={id} type="date" className="in" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
        <Field label="Valor da parcela" required hint={value > 0 && value < outstanding ? 'Baixa parcial: o restante continua em aberto.' : undefined}>
          {(id) => <div className="in in--prefix"><span>R$</span><input id={id} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>}
        </Field>
        <Field label="Juros">{(id) => <div className="in in--prefix"><span>R$</span><input id={id} inputMode="decimal" value={interest} placeholder="0,00" onChange={(e) => setInterest(e.target.value)} /></div>}</Field>
        <Field label="Multa">{(id) => <div className="in in--prefix"><span>R$</span><input id={id} inputMode="decimal" value={penalty} placeholder="0,00" onChange={(e) => setPenalty(e.target.value)} /></div>}</Field>
        <Field label="Desconto">{(id) => <div className="in in--prefix"><span>R$</span><input id={id} inputMode="decimal" value={discount} placeholder="0,00" onChange={(e) => setDiscount(e.target.value)} /></div>}</Field>
        <Field label="Forma">
          {(id) => (
            <select id={id} className="in" value={method} onChange={(e) => setMethod(e.target.value)}>
              {SETTLE_METHODS.map((m) => <option key={m} value={m}>{PAYMENT_METHODS[m]}</option>)}
            </select>
          )}
        </Field>
        <Field label="Conta bancária" span={2}>
          {(id) => (
            <select id={id} className="in" value={account} onChange={(e) => setAccount(e.target.value)}>
              <option value="">Sem conta</option>
              {accounts.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
            </select>
          )}
        </Field>
        <Field label="Referência" span={2} hint="ID do PIX, número do comprovante etc.">{(id) => <input id={id} className="in" value={reference} onChange={(e) => setReference(e.target.value)} />}</Field>
        <Field label="Observações" span={2}>{(id) => <textarea id={id} className="in" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />}</Field>
      </div>
      <AnimatePresence>
        {error && <motion.p className="form-alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{error}</motion.p>}
      </AnimatePresence>
    </Modal>
  )
}

// ---------------- Estornar baixa ----------------

export function ReverseModal({ cfg, fin, entry, onClose, onDone }: {
  cfg: KindConfig; fin: FinanceApi; entry: Row | null; onClose: () => void; onDone: () => void
}) {
  const toast = useToast()
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { setReason(''); setError(null) }, [entry])

  async function submit() {
    if (reason.trim().length < 3) return setError('Explique o motivo do estorno.')
    setBusy(true)
    try {
      await fin.reverse(entry!.id, reason.trim())
      toast('ok', 'Estorno registrado.')
      onDone()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={!!entry}
      onClose={onClose}
      title={`Estornar ${cfg.settle.past.toLowerCase()}`}
      subtitle={entry ? <>{fmtMoney(entry.amount)} em {new Date(entry[cfg.settle.dateField]).toLocaleDateString('pt-BR')}. O valor volta para o saldo da parcela.</> : null}
      footer={<>
        <button className="btn btn--ghost" onClick={onClose}>Voltar</button>
        <SubmitButton busy={busy} className="btn btn--danger" onClick={submit}>Estornar</SubmitButton>
      </>}
    >
      <Field label="Motivo" required error={error ?? undefined}>
        {(id) => <textarea id={id} className="in" rows={3} value={reason} autoFocus onChange={(e) => { setReason(e.target.value); setError(null) }} placeholder="Ex.: valor lançado em duplicidade" />}
      </Field>
    </Modal>
  )
}

// ---------------- Cancelar título ----------------

export function CancelModal({ cfg, open, onClose, onConfirm, busy }: {
  cfg: KindConfig; open: boolean; onClose: () => void; onConfirm: () => void; busy: boolean
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Cancelar ${cfg.singular.toLowerCase()}?`}
      subtitle="Todas as parcelas em aberto serão canceladas. Baixas já registradas precisam ser estornadas antes."
      width={440}
      footer={<>
        <button className="btn btn--ghost" onClick={onClose}>Voltar</button>
        <SubmitButton busy={busy} className="btn btn--danger" onClick={onConfirm}>Cancelar {cfg.singular.toLowerCase()}</SubmitButton>
      </>}
    >
      <p className="form-note" style={{ margin: 0 }}>Essa ação não pode ser desfeita por aqui.</p>
    </Modal>
  )
}

// ---------------- Emitir PIX / boleto ----------------

export function ChargeModal({ fin, installment, accounts, onClose, onDone }: {
  fin: FinanceApi; installment: Row | null; accounts: Option[]; onClose: () => void; onDone: () => void
}) {
  const toast = useToast()
  const providers = [...new Set(accounts.map((a) => a.meta?.provider).filter((p) => p === 'inter' || p === 'efi'))] as string[]
  const [provider, setProvider] = useState('')
  const [kind, setKind] = useState<'pix' | 'boleto'>('pix')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Row | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setProvider(providers[0] ?? '')
    setKind('pix'); setResult(null); setError(null); setCopied(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [installment])

  async function submit() {
    if (!provider) return setError('Nenhuma conta Inter ou Efí configurada em Integrações.')
    setBusy(true)
    setError(null)
    try {
      const c = await fin.charge(installment!.id, provider, kind)
      setResult(c)
      toast('ok', kind === 'pix' ? 'PIX gerado.' : 'Boleto gerado.')
      onDone()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const code = result?.pix_copy_paste || result?.digitable_line
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { toast('error', 'Não foi possível copiar.') }
  }

  return (
    <Modal
      open={!!installment}
      onClose={onClose}
      title={result ? 'Cobrança emitida' : 'Emitir cobrança'}
      subtitle={installment ? <>Parcela {installment.installment_number}/{installment.total_installments} · {fmtMoney(installment.outstanding_amount)}</> : null}
      width={480}
      footer={result
        ? <button className="btn btn--primary" onClick={onClose}>Concluir</button>
        : <>
            <button className="btn btn--ghost" onClick={onClose}>Cancelar</button>
            <SubmitButton busy={busy} onClick={submit}>Emitir {kind === 'pix' ? 'PIX' : 'boleto'}</SubmitButton>
          </>}
    >
      <AnimatePresence mode="wait" initial={false}>
        {!result ? (
          <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="choice">
              {(['pix', 'boleto'] as const).map((k) => (
                <button key={k} type="button" className="choice__opt" aria-pressed={kind === k} onClick={() => setKind(k)}>
                  {k === 'pix' ? <QrCode size={22} /> : <Barcode size={22} />}
                  <b>{k === 'pix' ? 'PIX' : 'Boleto'}</b>
                  <small>{k === 'pix' ? 'Copia e cola, compensa na hora' : 'Linha digitável e PDF'}</small>
                  {kind === k && <motion.span layoutId="choice-ring" className="choice__ring" />}
                </button>
              ))}
            </div>
            <Field label="Banco emissor">
              {(id) => (
                <select id={id} className="in" value={provider} onChange={(e) => setProvider(e.target.value)}>
                  {providers.length === 0 && <option value="">Nenhuma integração bancária</option>}
                  {providers.map((p) => <option key={p} value={p}>{p === 'inter' ? 'Banco Inter' : 'Efí'}</option>)}
                </select>
              )}
            </Field>
            {error && <p className="form-alert">{error}</p>}
          </motion.div>
        ) : (
          <motion.div key="done" className="charge-done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}>
            <motion.span className="charge-done__icon" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18, delay: 0.1 }}>
              <Check size={26} />
            </motion.span>
            {code ? (
              <>
                <p>{result.kind === 'pix' ? 'PIX copia e cola' : 'Linha digitável'}</p>
                <code className="charge-code">{code}</code>
                <button className="btn btn--ghost" onClick={copy}>{copied ? <Check size={15} /> : <Copy size={15} />} {copied ? 'Copiado' : 'Copiar'}</button>
              </>
            ) : (
              <p>{result.last_error || 'Cobrança registrada. O banco ainda está processando.'}</p>
            )}
            {(result.pdf_url || result.payment_url) && (
              <a className="link" href={result.pdf_url || result.payment_url} target="_blank" rel="noreferrer">Abrir {result.pdf_url ? 'PDF' : 'link de pagamento'} <ExternalLink size={13} /></a>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </Modal>
  )
}
