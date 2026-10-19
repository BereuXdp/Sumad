// Mesmas colunas "Documentos" e "Baixar" de Orçamentos, adaptadas a receitas e despesas.
import { useState } from 'react'
import { motion } from 'motion/react'
import { Barcode, FileCode2, FileText, Landmark, Paperclip, ReceiptText } from 'lucide-react'
import { api } from '../api/client'
import { useAuth } from '../auth'
import { useToast } from '../components/ui'
import type { Row } from '../resources/types'
import { activeCharges, BASE, DocIcon, downloadText, PixIcon } from './QuoteDocs'

// Cobranças ficam nas parcelas (a lista de receitas já traz parcelas e cobranças).
const chargesOf = (row: Row): Row[] =>
  activeCharges([...(row.installments ?? []).flatMap((i: Row) => i.charges ?? []), ...(row._charges ?? [])])

const issuedNfse = (row: Row): Row | undefined => (row.nfse_issues ?? []).find((n: Row) => n.status === 'ISSUED' && n.has_xml)

// Anexos de despesa ainda não têm schema publicado; aceita {file|url|file_url, name}.
const attachmentUrl = (a: Row) => a?.file_url || a?.url || a?.file || ''
const boletoAttachment = (row: Row): Row | undefined =>
  (row.attachments ?? row._attachments ?? []).find((a: Row) => /boleto/i.test(`${a.name ?? ''} ${a.kind ?? ''} ${a.description ?? ''}`)) ??
  (row.attachments ?? row._attachments ?? [])[0]

function DlButton({ title, disabled, busy, onClick, children }: {
  title: string; disabled: boolean; busy?: boolean; onClick: () => void; children: React.ReactNode
}) {
  return (
    <motion.button
      type="button" className="doc-dl__btn" disabled={disabled || busy} title={title} aria-label={title}
      onClick={(e) => { e.stopPropagation(); onClick() }} whileTap={{ scale: 0.9 }}
    >
      {busy ? <FileCode2 size={16} className="spin" /> : children}
    </motion.button>
  )
}

// ---------------- Contas a receber ----------------

export function ReceivableDocs({ row }: { row: Row }) {
  const { mode } = useAuth()
  const toast = useToast()
  const charges = chargesOf(row)
  const boleto = charges.find((c) => c.kind === 'boleto')
  const pix = charges.find((c) => c.pix_copy_paste)
  const nfse = issuedNfse(row)
  const hint = row.status === 'CANCELLED' ? 'receita cancelada' : 'emita no detalhe da receita'

  return (
    <div className="doc-icos">
      <DocIcon
        title={boleto ? `Boleto emitido (${boleto.provider_display ?? boleto.provider}) · clique para copiar a linha digitável` : `Sem boleto · ${hint}`}
        done={!!boleto} disabled={!boleto?.digitable_line}
        onClick={() => navigator.clipboard.writeText(boleto!.digitable_line).then(() => toast('ok', 'Linha digitável copiada.'))}
      >
        <Barcode size={17} />
      </DocIcon>
      <DocIcon
        title={pix ? 'PIX emitido · clique para copiar o copia e cola' : `Sem PIX · ${hint}`}
        done={!!pix} disabled={!pix} tone="is-pix"
        onClick={() => navigator.clipboard.writeText(pix!.pix_copy_paste).then(() => toast('ok', 'PIX copia e cola copiado.'))}
      >
        <PixIcon size={16} />
      </DocIcon>
      <DocIcon
        title={row.source_quote ? `Abrir PDF do orçamento${row.source_quote_title ? ` "${row.source_quote_title}"` : ''}` : 'Receita sem orçamento de origem'}
        done={!!row.source_quote} disabled={!row.source_quote}
        onClick={() => mode === 'demo' ? toast('ok', 'Modo demonstração: o PDF abre no SUMAD real.') : window.open(`${BASE}/quotes/${row.source_quote}/pdf/`, '_blank', 'noopener')}
      >
        <FileText size={17} />
      </DocIcon>
      <DocIcon title={nfse ? `NFS-e ${nfse.invoice_number ?? ''} emitida` : row.generate_nfse ? 'NFS-e na fila ou com erro' : 'Sem NFS-e'} done={!!nfse} disabled tone={nfse ? 'is-mail' : ''}>
        <ReceiptText size={17} />
      </DocIcon>
    </div>
  )
}

export function ReceivableDownloads({ row }: { row: Row }) {
  const { mode } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const nfse = issuedNfse(row)
  const boleto = chargesOf(row).find((c) => c.kind === 'boleto' && (c.pdf_url || c.payment_url))

  async function downloadNfse() {
    setBusy(true)
    try {
      const d = mode === 'demo'
        ? { xml: `<?xml version="1.0" encoding="UTF-8"?>\n<!-- NFS-e fictícia do modo demonstração -->\n<Nfse><Numero>${nfse!.invoice_number}</Numero></Nfse>` }
        : await api<Row>(`/fiscal/nfse/${nfse!.id}/xml/`)
      if (!d.xml) throw new Error('A prefeitura ainda não devolveu o XML desta nota.')
      downloadText(`nfse-${nfse!.invoice_number || nfse!.id}.xml`, d.xml, 'application/xml')
    } catch (e) {
      toast('error', (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="doc-dl">
      <DlButton title={nfse ? `Baixar cupom fiscal · NFS-e ${nfse.invoice_number ?? ''} (XML)` : 'Sem NFS-e emitida'} disabled={!nfse} busy={busy} onClick={downloadNfse}>
        <ReceiptText size={16} />
      </DlButton>
      <DlButton
        title={boleto ? 'Baixar boleto (PDF)' : 'Sem boleto com PDF'} disabled={!boleto}
        onClick={() => mode === 'demo' ? toast('ok', 'Modo demonstração: o PDF do boleto vem do banco no SUMAD real.') : window.open(boleto!.pdf_url || boleto!.payment_url, '_blank', 'noopener')}
      >
        <FileText size={16} />
      </DlButton>
    </div>
  )
}

// ---------------- Contas a pagar ----------------

export function PayableDocs({ row }: { row: Row }) {
  const boleto = boletoAttachment(row)
  const paidEntries = (row.payments ?? []).filter((p: Row) => !p.reversed_at)
  const receipt = paidEntries.find((p: Row) => p.receipt_file)
  const fromPurchase = !!row.source_purchase_entry

  return (
    <div className="doc-icos">
      <DocIcon title={fromPurchase ? `Nota de compra vinculada${row.document_number ? ` · ${row.document_number}` : ''}` : 'Despesa sem nota de compra'} done={fromPurchase} disabled>
        <ReceiptText size={17} />
      </DocIcon>
      <DocIcon title={boleto ? `Boleto anexado${boleto.name ? ` · ${boleto.name}` : ''}` : 'Sem boleto anexado'} done={!!boleto} disabled>
        <Barcode size={17} />
      </DocIcon>
      <DocIcon
        title={receipt ? 'Comprovante de pagamento anexado' : paidEntries.length ? 'Pago, sem comprovante anexado' : 'Sem pagamento registrado'}
        done={!!receipt} disabled tone={paidEntries.length ? 'is-mail' : ''}
      >
        {receipt ? <Paperclip size={16} /> : <Landmark size={16} />}
      </DocIcon>
    </div>
  )
}

export function PayableDownloads({ row }: { row: Row }) {
  const { mode } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const boleto = boletoAttachment(row)
  const url = boleto ? attachmentUrl(boleto) : ''

  // Despesa → entrada de compra → chave de acesso → documento captado na SEFAZ → XML.
  async function downloadNota() {
    setBusy(true)
    try {
      if (mode === 'demo') {
        downloadText(`nfe-${row.document_number || row.id}.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<!-- NF-e fictícia do modo demonstração -->\n<nfeProc><NFe><infNFe><ide><nNF>${row.document_number ?? ''}</nNF></ide></infNFe></NFe></nfeProc>`, 'application/xml')
        return
      }
      const entry = await api<Row>(`/purchases/entries/${row.source_purchase_entry}/`)
      if (!entry.access_key) throw new Error('A entrada de compra não tem chave de acesso (lançamento manual).')
      const docs = await api<{ results: Row[] }>('/fiscal/documents/', { query: { search: entry.access_key, page_size: 5 } })
      const doc = docs.results.find((d) => d.access_key === entry.access_key)
      if (!doc) throw new Error('A nota não foi encontrada nos documentos da SEFAZ.')
      const x = await api<Row>(`/fiscal/documents/${doc.id}/xml/`)
      if (!x.xml) throw new Error('O XML desta nota ainda não está disponível.')
      downloadText(`nfe-${entry.document_number || entry.access_key}.xml`, x.xml, 'application/xml')
    } catch (e) {
      toast('error', (e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="doc-dl">
      <DlButton title={row.source_purchase_entry ? 'Baixar nota fiscal de compra (XML)' : 'Despesa sem nota de compra'} disabled={!row.source_purchase_entry} busy={busy} onClick={downloadNota}>
        <ReceiptText size={16} />
      </DlButton>
      <DlButton
        title={url ? 'Baixar boleto anexado' : 'Sem boleto anexado'} disabled={!url}
        onClick={() => mode === 'demo' ? toast('ok', 'Modo demonstração: o anexo abre no SUMAD real.') : window.open(url, '_blank', 'noopener')}
      >
        <FileText size={16} />
      </DlButton>
    </div>
  )
}
