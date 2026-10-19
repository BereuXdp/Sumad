import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { AlertTriangle, Building, CheckCircle2, MapPin, Scale, Settings2 } from 'lucide-react'
import { PageHeader } from '../components/PageHeader'
import { cardVariants, gridVariants } from '../components/Card'
import { fmtMoney, orgLogoSrc } from '../format'
import { useApi } from '../resources/useApi'
import type { Row } from '../resources/types'

const mockOrg = (): Row => ({
  name: 'Empresa Demo', legal_name: 'Empresa Demo Tecnologia Ltda', trade_name: 'Empresa Demo', tax_id: '00.000.000/0001-00',
  state_registration: 'Isento', municipal_registration: '123456', email: 'contato@empresademo.com.br', phone: '(85) 3000-0000',
  billing_email: 'financeiro@empresademo.com.br', billing_phone: '(85) 3000-0001',
  postal_code: '60000-000', street: 'Av. Exemplo', number: '1000', complement: 'Sala 12', district: 'Centro', city: 'Fortaleza', state: 'CE',
  is_profile_complete: false, profile_missing_fields: ['legal_representative_tax_id'],
  legal_representative_name: 'Responsável Demo', legal_representative_tax_id: '', on_site_sla_hours: 24, cancellation_notice_days: 30,
  additional_camera_price: '45.00', has_logo: false, logo_url: '',
})

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="kv">
      <span>{label}</span>
      <b>{value || <span className="muted">Não informado</span>}</b>
    </div>
  )
}

function Section({ icon, title, children, span = 'span-6' }: { icon: ReactNode; title: string; children: ReactNode; span?: string }) {
  return (
    <motion.section className={`card ${span}`} variants={cardVariants}>
      <header className="integ__head">
        <span className="integ__icon">{icon}</span>
        <h2 className="card__title">{title}</h2>
      </header>
      <div className="kv-list">{children}</div>
    </motion.section>
  )
}

const MISSING: Record<string, string> = {
  legal_representative_name: 'Nome do representante legal', legal_representative_tax_id: 'CPF do representante legal',
  postal_code: 'CEP', street: 'Logradouro', number: 'Número', city: 'Cidade', state: 'UF', tax_id: 'CNPJ', email: 'E-mail', phone: 'Telefone',
}

export function Organization() {
  const { data: o, error } = useApi<Row>('/organizations/current/', mockOrg)

  return (
    <main className="main">
      <PageHeader group="Sistema" title="Configurações" description="Dados da organização usados em documentos, contratos, cobranças e NFS-e." />

      {error && <div className="card error-card"><AlertTriangle size={18} /> <b>Não foi possível carregar.</b> <span>{error.message}</span></div>}

      {!o && !error && <div className="grid">{[12, 6, 6, 6, 6].map((s, i) => <div key={i} className={`card skeleton span-${s}`} style={{ height: s === 12 ? 140 : 240 }} />)}</div>}

      {o && (
        <motion.div className="grid" variants={gridVariants} initial="hidden" animate="show">
          <motion.section className="card span-12 org-hero" variants={cardVariants}>
            <div className="org-hero__logo">
              {o.has_logo ? <img src={orgLogoSrc(o.logo_url)} alt="" /> : (o.trade_name || o.name || '?').slice(0, 1)}
            </div>
            <div className="org-hero__main">
              <h2>{o.trade_name || o.name}</h2>
              <p>{o.legal_name} · <span className="mono">{o.tax_id}</span></p>
            </div>
            {o.is_profile_complete ? (
              <span className="status status--ok"><CheckCircle2 size={14} /> Cadastro completo</span>
            ) : (
              <div className="org-hero__missing">
                <span className="status status--warn"><AlertTriangle size={14} /> Cadastro incompleto</span>
                {Array.isArray(o.profile_missing_fields) && o.profile_missing_fields.length > 0 && (
                  <small>Falta: {o.profile_missing_fields.map((f: string) => MISSING[f] ?? f).join(', ')}</small>
                )}
              </div>
            )}
          </motion.section>

          <Section icon={<Building size={18} />} title="Identificação">
            <Field label="Razão social" value={o.legal_name} />
            <Field label="Nome fantasia" value={o.trade_name} />
            <Field label="CNPJ" value={o.tax_id} />
            <Field label="Inscrição estadual" value={o.state_registration} />
            <Field label="Inscrição municipal" value={o.municipal_registration} />
          </Section>

          <Section icon={<MapPin size={18} />} title="Contato e endereço">
            <Field label="E-mail" value={o.email} />
            <Field label="Telefone" value={o.phone} />
            <Field label="E-mail de cobrança" value={o.billing_email} />
            <Field label="Endereço" value={[o.street, o.number, o.complement].filter(Boolean).join(', ')} />
            <Field label="Bairro / cidade" value={[o.district, [o.city, o.state].filter(Boolean).join('/')].filter(Boolean).join(' · ')} />
            <Field label="CEP" value={o.postal_code} />
          </Section>

          <Section icon={<Scale size={18} />} title="Representante legal">
            <Field label="Nome" value={o.legal_representative_name} />
            <Field label="CPF" value={o.legal_representative_tax_id} />
          </Section>

          <Section icon={<Settings2 size={18} />} title="Padrões de contrato">
            <Field label="SLA de atendimento presencial" value={o.on_site_sla_hours ? `${o.on_site_sla_hours} horas` : ''} />
            <Field label="Aviso prévio de cancelamento" value={o.cancellation_notice_days ? `${o.cancellation_notice_days} dias` : ''} />
            <Field label="Preço por câmera adicional" value={o.additional_camera_price ? fmtMoney(o.additional_camera_price) : ''} />
          </Section>
        </motion.div>
      )}
    </main>
  )
}
