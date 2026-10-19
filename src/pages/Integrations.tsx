import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { Building2, FileCheck2, Landmark, Mail, MessageCircle, RefreshCw } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { cardVariants, gridVariants } from '../components/Card'
import { StatusBadge } from '../components/StatusBadge'
import { fmtDate, fmtDateTime } from '../format'
import { asList, useApi } from '../resources/useApi'
import type { Row } from '../resources/types'
import { isoDateTime, isoDay, rand } from '../resources/fake'

function Item({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="kv">
      <span>{label}</span>
      <b>{value ?? '—'}</b>
    </div>
  )
}

function IntegrationCard({ icon, title, ok, okLabel, children, span = 'span-4' }: {
  icon: ReactNode; title: string; ok: boolean; okLabel?: string; children: ReactNode; span?: string
}) {
  return (
    <motion.section className={`card integ ${span}`} variants={cardVariants} whileHover={{ y: -3 }}>
      <header className="integ__head">
        <span className={`integ__icon ${ok ? 'is-ok' : ''}`}>{icon}</span>
        <h2 className="card__title">{title}</h2>
        <StatusBadge value={ok ? 'ACTIVE' : 'PENDING'} label={okLabel ?? (ok ? 'Configurado' : 'Pendente')} />
      </header>
      <div className="kv-list">{children}</div>
    </motion.section>
  )
}

const r = rand(7)
const mockOrg = (): Row => ({
  smtp_configured: true, smtp_host: 'smtp.empresademo.com.br', smtp_from_email: 'financeiro@empresademo.com.br', smtp_last_tested_at: isoDateTime(-3, r), smtp_last_test_result: 'ok',
  evolution_configured: true, evolution_instance: 'empresa-demo', evolution_last_tested_at: isoDateTime(-1, r), evolution_last_test_result: 'ok',
  sumos_api_key_configured: false, sumos_last_synced_at: null, sumos_last_sync_result: '',
})
const mockBanks = (): Row[] => [
  { id: '1', provider_display: 'Banco Inter', label: 'Inter PJ', environment: 'production', is_configured: true, is_active: true, last_validated_at: isoDateTime(0, r), last_validation_error: '' },
  { id: '2', provider_display: 'Efí', label: 'Efí cobranças', environment: 'production', is_configured: true, is_active: true, last_validated_at: isoDateTime(-2, r), last_validation_error: '' },
]
const mockFiscal = (): Row => ({
  cnpj: '00.000.000/0001-00', environment_display: 'Produção', certificate_status: 'valid', certificate_status_display: 'Válido',
  certificate_not_after: isoDay(210), last_successful_sync_at: isoDateTime(0, r), auto_sync: true, auto_import_xml: true,
  inbox_counts: { new: 2, waiting_xml: 3, ready: 1, error: 0 },
})
const mockTemplates = (): Row[] => ['Envio de orçamento', 'Envio de contrato', 'Cobrança PIX', 'Boleto emitido', 'Lembrete de vencimento', 'Recibo de pagamento']
  .map((name, i) => ({ id: String(i), name, subject: `${name} · {{organizacao}}`, is_active: i !== 4, updated_at: isoDateTime(-i * 9, r) }))

const tested = (at?: string | null, result?: string) => (at ? `${fmtDateTime(at)}${result ? ` · ${result}` : ''}` : 'Nunca testado')

export function Integrations() {
  const org = useApi<Row>('/organizations/current/', mockOrg)
  const banks = useApi<Row[]>('/integrations/banks/', mockBanks)
  const fiscal = useApi<Row>('/fiscal/connections/', mockFiscal)
  const templates = useApi<Row[]>('/integrations/email/templates/', mockTemplates)

  const o = org.data
  const fc = fiscal.data ? asList<Row>(fiscal.data)[0] : null
  const error = org.error || banks.error || fiscal.error || templates.error

  return (
    <main className="main">
      <PageHeader group="Sistema" title="Integrações" description="Bancos, SEFAZ/NFS-e, e-mail e WhatsApp usados pelo SUMAD. A edição das credenciais continua no sistema atual." />

      {error && <div className="card error-card"><b>Parte das integrações não carregou.</b> <span>{error.message}</span></div>}

      {!o ? (
        <div className="grid">{[4, 4, 4, 6, 6].map((s, i) => <div key={i} className={`card skeleton span-${s}`} style={{ height: 220 }} />)}</div>
      ) : (
        <motion.div className="grid" variants={gridVariants} initial="hidden" animate="show">
          {asList<Row>(banks.data).map((b) => (
            <IntegrationCard key={b.id} icon={<Landmark size={18} />} title={b.label || b.provider_display} ok={b.is_configured && b.is_active} okLabel={b.is_configured ? (b.is_active ? 'Conectado' : 'Inativo') : 'Pendente'}>
              <Item label="Banco" value={b.provider_display} />
              <Item label="Ambiente" value={b.environment === 'production' ? 'Produção' : b.environment === 'sandbox' ? 'Sandbox' : b.environment} />
              <Item label="Última validação" value={b.last_validated_at ? fmtDateTime(b.last_validated_at) : 'Nunca'} />
              {b.last_validation_error && <p className="integ__err">{b.last_validation_error}</p>}
            </IntegrationCard>
          ))}

          {fc && (
            <IntegrationCard icon={<FileCheck2 size={18} />} title="SEFAZ e NFS-e" ok={fc.certificate_status === 'valid' || fc.certificate_status === 'expiring'} okLabel={fc.certificate_status_display || 'Sem certificado'}>
              <Item label="CNPJ" value={fc.cnpj} />
              <Item label="Ambiente" value={fc.environment_display} />
              <Item label="Certificado válido até" value={fmtDate(fc.certificate_not_after)} />
              <Item label="Última sincronização" value={fmtDateTime(fc.last_successful_sync_at)} />
              <Item label="Sincronização automática" value={fc.auto_sync ? 'Ligada' : 'Desligada'} />
              {fc.inbox_counts && (
                <div className="integ__counts">
                  <span><b>{fc.inbox_counts.new}</b> novas</span>
                  <span><b>{fc.inbox_counts.waiting_xml}</b> aguardando XML</span>
                  <span><b>{fc.inbox_counts.ready}</b> prontas</span>
                  <span className={fc.inbox_counts.error ? 'neg' : ''}><b>{fc.inbox_counts.error}</b> com erro</span>
                </div>
              )}
            </IntegrationCard>
          )}

          <IntegrationCard icon={<Mail size={18} />} title="E-mail (SMTP)" ok={!!o.smtp_configured}>
            <Item label="Servidor" value={o.smtp_host || '—'} />
            <Item label="Remetente" value={o.smtp_from_email || '—'} />
            <Item label="Último teste" value={tested(o.smtp_last_tested_at, o.smtp_last_test_result)} />
          </IntegrationCard>

          <IntegrationCard icon={<MessageCircle size={18} />} title="WhatsApp (Evolution)" ok={!!o.evolution_configured}>
            <Item label="Instância" value={o.evolution_instance || '—'} />
            <Item label="Último teste" value={tested(o.evolution_last_tested_at, o.evolution_last_test_result)} />
          </IntegrationCard>

          <IntegrationCard icon={<RefreshCw size={18} />} title="SUMOS" ok={!!o.sumos_api_key_configured}>
            <Item label="Chave de API" value={o.sumos_api_key_configured ? 'Configurada' : 'Não configurada'} />
            <Item label="Última sincronização" value={o.sumos_last_synced_at ? fmtDateTime(o.sumos_last_synced_at) : 'Nunca'} />
          </IntegrationCard>

          <motion.section className="card span-12" variants={cardVariants}>
            <header className="card__head">
              <div>
                <h2 className="card__title"><Building2 size={16} style={{ verticalAlign: '-2px', marginRight: 8 }} />Modelos de e-mail</h2>
                <p className="card__sub">Textos usados no envio de orçamentos, contratos e cobranças.</p>
              </div>
            </header>
            <ul className="tpl-list">
              {asList<Row>(templates.data).map((t) => (
                <li key={t.id}>
                  <div><b>{t.name}</b><small>{t.subject}</small></div>
                  <span className="muted">{fmtDate(t.updated_at)}</span>
                  <StatusBadge value={!!t.is_active} />
                </li>
              ))}
            </ul>
          </motion.section>
        </motion.div>
      )}
    </main>
  )
}
