import { useEffect, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { Barcode, Check, FileText, FileCode2, Mail, ReceiptText } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../auth'
import { Modal, SubmitButton, useToast } from '../components/ui'
import type { Row } from '../resources/types'

// ---------------- cobranças das receitas geradas por orçamentos ----------------
// O orçamento não traz as cobranças; elas ficam nas parcelas da receita (receivable_id).
// Uma única consulta traz todas as receitas de origem "orçamento" com parcelas e cobranças.

type Charges = Map<string, Row[]>
let cache: { at: number; promise: Promise<Charges> } | null = null
const listeners = new Set<() => void>()

function loadCharges(force = false): Promise<Charges> {
  if (!force && cache && Date.now() - cache.at < 60_000) return cache.promise
  const promise = api<{ results: Row[] }>('/receivables/', { query: { origin: 'QUOTE', page_size: 500 } })
    .then((d) => new Map(d.results.map((r) => [r.id as string, (r.installments ?? []).flatMap((i: Row) => i.charges ?? [])])))
    .catch(() => new Map() as Charges)
  cache = { at: Date.now(), promise }
  promise.then(() => listeners.forEach((l) => l()))
  return promise
}

function useCharges(row: Row): Row[] {
  const { mode } = useAuth()
  const [map, setMap] = useState<Charges | null>(null)
  useEffect(() => {
    if (mode === 'demo') return
    let alive = true
    const update = () => loadCharges().then((m) => alive && setMap(m))
    update()
    listeners.add(update)
    return () => { alive = false; listeners.delete(update) }
  }, [mode])
  if (mode === 'demo') return row._charges ?? []
  return row.receivable_id ? map?.get(row.receivable_id) ?? [] : []
}

export const activeCharges = (cs: Row[]) => cs.filter((c) => c.status !== 'canceled' && c.status !== 'failed')

// ---------------- ícones ----------------

// Losango do PIX (a lucide não tem o símbolo).
export function PixIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2.5 15.6 6.1a2.8 2.8 0 0 1-2 .8h-.1L12 5.4l-1.5 1.5h-.1a2.8 2.8 0 0 1-2-.8L12 2.5Z" />
      <path d="M17.9 8.4 21.5 12l-3.6 3.6a2.8 2.8 0 0 1-.8-2v-.1l1.5-1.5-1.5-1.5v-.1c0-.7.3-1.4.8-2Z" />
      <path d="M12 21.5 8.4 17.9a2.8 2.8 0 0 1 2-.8h.1l1.5 1.5 1.5-1.5h.1c.7 0 1.4.3 2 .8L12 21.5Z" />
      <path d="M6.1 15.6 2.5 12l3.6-3.6c.5.6.8 1.3.8 2v.1L5.4 12l1.5 1.5v.1c0 .7-.3 1.4-.8 2Z" />
      <path d="m12 8.8 3.2 3.2-3.2 3.2L8.8 12 12 8.8Z" />
    </svg>
  )
}

export function DocIcon({ title, done, onClick, disabled, children, tone }: {
  title: string; done?: boolean; onClick?: () => void; disabled?: boolean; children: ReactNode; tone?: string
}) {
  return (
    <motion.button
      type="button"
      className={`doc-ico ${done ? 'is-done' : ''} ${tone ?? ''}`}
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={(e) => { e.stopPropagation(); onClick?.() }}
      whileHover={disabled ? undefined : { y: -2 }}
      whileTap={disabled ? undefined : { scale: 0.9 }}
    >
      {children}
      {done && (
        <motion.span className="doc-ico__check" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 600, damping: 20 }}>
          <Check size={9} strokeWidth={4} />
        </motion.span>
      )}
    </motion.button>
  )
}

export const BASE = import.meta.env.VITE_API_BASE ?? '/api/v1'

export function downloadText(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ---------------- coluna "Documentos": boleto, PIX, PDF, e-mail ----------------

export function QuoteDocs({ row }: { row: Row }) {
  const { mode, can } = useAuth()
  const toast = useToast()
  const charges = activeCharges(useCharges(row))
  const boleto = charges.find((c) => c.kind === 'boleto')
  const pix = charges.find((c) => c.pix_copy_paste)
  const accepted = !!row.accepted_at
  const [confirm, setConfirm] = useState(false)
  const [sending, setSending] = useState(false)
  const receivableHint = row.receivable_id ? 'emita na receita gerada' : 'gere a receita primeiro'

  async function copyPix() {
    if (!pix) return
    try {
      await navigator.clipboard.writeText(pix.pix_copy_paste)
      toast('ok', 'PIX copia e cola copiado.')
    } catch { toast('error', 'Não foi possível copiar o PIX.') }
  }

  function openPdf() {
    if (mode === 'demo') return toast('ok', 'Modo demonstração: o PDF abre no SUMAD real.')
    window.open(`${BASE}/quotes/${row.id}/pdf/`, '_blank', 'noopener')
  }

  async function sendEmail() {
    setSending(true)
    try {
      if (mode !== 'demo') await api(`/quotes/${row.id}/send-email/`, { method: 'POST', body: {} })
      toast('ok', mode === 'demo' ? 'Modo demonstração: nenhum e-mail foi enviado.' : `Orçamento enviado para ${row.customer_name}.`)
      setConfirm(false)
    } catch (e) {
      toast('error', (e as Error).message)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="doc-icos">
      <DocIcon
        title={boleto ? `Boleto emitido (${boleto.provider_display ?? boleto.provider}) · ${boleto.status_display ?? boleto.status}` : `Sem boleto · ${receivableHint}`}
        done={!!boleto}
        disabled={!boleto}
        onClick={() => boleto?.digitable_line && navigator.clipboard.writeText(boleto.digitable_line).then(() => toast('ok', 'Linha digitável copiada.'))}
      >
        <Barcode size={17} />
      </DocIcon>
      <DocIcon title={pix ? 'PIX emitido · clique para copiar o copia e cola' : `Sem PIX · ${receivableHint}`} done={!!pix} disabled={!pix} onClick={copyPix} tone="is-pix">
        <PixIcon size={16} />
      </DocIcon>
      <DocIcon title={accepted ? `Aceito por ${row.accepted_name || 'cliente'} · abrir PDF` : 'Abrir PDF do orçamento'} done={accepted} onClick={openPdf}>
        <FileText size={17} />
      </DocIcon>
      <DocIcon title="Enviar por e-mail ao cliente" onClick={() => setConfirm(true)} disabled={!can('quotes.manage')} tone="is-mail">
        <Mail size={17} />
      </DocIcon>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Enviar orçamento por e-mail?"
        subtitle={<><b>{row.title}</b> será enviado para <b>{row.customer_name}</b> com o PDF e o link de aceite.</>}
        width={440}
        footer={<>
          <button className="btn btn--ghost" onClick={() => setConfirm(false)}>Cancelar</button>
          <SubmitButton busy={sending} onClick={sendEmail}><Mail size={15} /> Enviar</SubmitButton>
        </>}
      >
        <p className="form-note" style={{ margin: 0 }}>O e-mail usa o modelo "Envio de orçamento" configurado em Integrações.</p>
      </Modal>
    </div>
  )
}

// ---------------- coluna "Baixar": cupom fiscal (XML da NFS-e) e boleto ----------------

export function QuoteDownloads({ row }: { row: Row }) {
  const { mode } = useAuth()
  const toast = useToast()
  const charges = activeCharges(useCharges(row))
  const boleto = charges.find((c) => c.kind === 'boleto' && (c.pdf_url || c.payment_url))
  const nfse = (row.nfse_issues ?? []).find((n: Row) => n.status === 'ISSUED' && n.has_xml)
  const [busy, setBusy] = useState(false)

  async function downloadNfse() {
    if (!nfse) return
    setBusy(true)
    try {
      const d = mode === 'demo'
        ? { xml: `<?xml version="1.0" encoding="UTF-8"?>\n<!-- NFS-e fictícia do modo demonstração -->\n<Nfse><Numero>${nfse.invoice_number}</Numero></Nfse>`, invoice_number: nfse.invoice_number }
        : await api<Row>(`/fiscal/nfse/${nfse.id}/xml/`)
      if (!d.xml) throw new Error('A prefeitura ainda não devolveu o XML desta nota.')
      downloadText(`nfse-${d.invoice_number || nfse.invoice_number || nfse.id}.xml`, d.xml, 'application/xml')
    } catch (e) {
      toast('error', (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function downloadBoleto() {
    if (!boleto) return
    if (mode === 'demo') return toast('ok', 'Modo demonstração: o PDF do boleto vem do banco no SUMAD real.')
    window.open(boleto.pdf_url || boleto.payment_url, '_blank', 'noopener')
  }

  return (
    <div className="doc-dl">
      <motion.button
        type="button" className="doc-dl__btn" disabled={!nfse || busy}
        title={nfse ? `Baixar cupom fiscal · NFS-e ${nfse.invoice_number ?? ''} (XML)` : 'Sem NFS-e emitida'}
        aria-label="Baixar cupom fiscal"
        onClick={(e) => { e.stopPropagation(); downloadNfse() }}
        whileTap={{ scale: 0.9 }}
      >
        {busy ? <FileCode2 size={16} className="spin" /> : <ReceiptText size={16} />}
      </motion.button>
      <motion.button
        type="button" className="doc-dl__btn" disabled={!boleto}
        title={boleto ? 'Baixar boleto (PDF)' : 'Sem boleto com PDF'}
        aria-label="Baixar boleto"
        onClick={(e) => { e.stopPropagation(); downloadBoleto() }}
        whileTap={{ scale: 0.9 }}
      >
        <FileText size={16} />
      </motion.button>
    </div>
  )
}

export const refreshQuoteCharges = () => loadCharges(true)
