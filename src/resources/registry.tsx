// Configuração das telas de lista. Campos e filtros conferidos no schema (docs/openapi.json)
// e nos parâmetros aceitos pela API em 16/10/2026: search, page, page_size, status, origin,
// is_active (fornecedores, catálogo, códigos NFS-e), item_type, direction, match_status, movement_type.
import { Cell } from '../components/DataTable'
import { StatusBadge } from '../components/StatusBadge'
import { QuoteDocs, QuoteDownloads } from '../quotes/QuoteDocs'
import { PayableDocs, PayableDownloads, ReceivableDocs, ReceivableDownloads } from '../quotes/FinanceDocs'
import { fmtDate, fmtDateTime, fmtMoney, fmtQty } from '../format'
import {
  amount, cnpj, companies, cpf, int, isoDateTime, isoDay, people, phone, pick, products, rand, services, slug, suppliers, uuid,
} from './fake'
import type { Filter, PageConfig, Row } from './types'

const opts = (o: Record<string, string>) => Object.entries(o).map(([value, label]) => ({ value, label }))
const statusFilter = (o: Record<string, string>, label = 'Todos os status'): Filter => ({ param: 'status', label, options: opts(o) })
const activeFilter: Filter = { param: 'is_active', label: 'Ativos e inativos', options: opts({ true: 'Ativos', false: 'Inativos' }) }

const money = (k: string) => (r: Row) => <span className="num">{fmtMoney(r[k])}</span>
const status = (k = 'status', display = 'status_display') => (r: Row) => <StatusBadge value={r[k]} label={r[display]} />
const active = (r: Row) => <StatusBadge value={!!r.is_active} />

const PAYMENT = { PIX: 'PIX', BOLETO: 'Boleto', BANK_TRANSFER: 'Transferência', CREDIT_CARD: 'Cartão de crédito', CASH: 'Dinheiro' }

// ---------- Comercial ----------

const CUSTOMER_STATUS = { active: 'Ativo', inactive: 'Inativo', prospect: 'Prospect' }

const clientes: PageConfig = {
  path: '/clientes', group: 'Comercial', title: 'Clientes', perm: 'customers.view',
  description: 'Cadastro, consulta e acompanhamento da base de clientes.',
  actions: [{ label: 'Novo cliente', perm: 'customers.manage', primary: true }],
  sources: [{
    id: 'customers', label: 'Clientes', endpoint: '/customers/',
    searchPlaceholder: 'Buscar por nome, CNPJ/CPF ou e-mail',
    filters: [statusFilter(CUSTOMER_STATUS)],
    detailHref: (r) => `/clientes/${r.id}`,
    columns: [
      { key: 'name', label: 'Cliente', primary: true, render: (r) => <Cell title={r.trade_name || r.name} sub={r.legal_name !== (r.trade_name || r.name) ? r.legal_name : r.customer_type_display} /> },
      { key: 'tax_id', label: 'Documento', render: (r) => <span className="mono">{r.tax_id || '—'}</span> },
      { key: 'contact', label: 'Contato', render: (r) => <Cell title={r.email || '—'} sub={r.phone} /> },
      { key: 'address', label: 'Endereço', render: (r) => <span className="muted clamp">{r.address || '—'}</span> },
      { key: 'status', label: 'Status', render: status() },
    ],
    mock: (i) => {
      const r = rand(i + 1)
      const name = companies[i % companies.length] + (i >= companies.length ? ` ${Math.floor(i / companies.length) + 1}` : '')
      const st = i % 11 === 0 ? 'prospect' : i % 17 === 0 ? 'inactive' : 'active'
      return {
        id: uuid(i, 1), name, trade_name: name, legal_name: `${name} Ltda`, customer_type: 'company', customer_type_display: 'Pessoa jurídica',
        tax_id: cnpj(r), email: `contato@${slug(name).replace(/\./g, '')}.com.br`, phone: phone(r),
        address: `Rua ${pick(r, ['das Flores', 'Monsenhor Tabosa', 'Barão de Studart', 'Dom Luís'])}, ${int(r, 10, 2000)} · Fortaleza/CE`,
        status: st, status_display: CUSTOMER_STATUS[st as keyof typeof CUSTOMER_STATUS],
      }
    },
  }],
}

const fornecedores: PageConfig = {
  path: '/fornecedores', group: 'Comercial', title: 'Fornecedores', perm: 'suppliers.view',
  description: 'Fornecedores usados em compras, entradas de nota e contas a pagar.',
  actions: [{ label: 'Novo fornecedor', perm: 'suppliers.manage', primary: true }],
  sources: [{
    id: 'suppliers', label: 'Fornecedores', endpoint: '/suppliers/',
    searchPlaceholder: 'Buscar por nome ou CNPJ',
    filters: [activeFilter],
    detailHref: (r) => `/fornecedores/${r.id}`,
    columns: [
      { key: 'name', label: 'Fornecedor', primary: true, render: (r) => <Cell title={r.trade_name || r.name} sub={r.legal_name} /> },
      { key: 'supplier_type_display', label: 'Tipo' },
      { key: 'tax_id', label: 'Documento', render: (r) => <span className="mono">{r.tax_id || '—'}</span> },
      { key: 'contact', label: 'Contato', render: (r) => <Cell title={r.email || '—'} sub={r.phone} /> },
      { key: 'is_active', label: 'Status', render: active },
    ],
    mockCount: 14,
    mock: (i) => {
      const r = rand(i + 50)
      const name = suppliers[i % suppliers.length]
      return {
        id: uuid(i, 2), name, trade_name: name, legal_name: `${name.replace(' Ltda', '')} Comércio Ltda`,
        supplier_type: 'COMPANY', supplier_type_display: 'Pessoa jurídica', tax_id: cnpj(r),
        email: `financeiro@${slug(name).replace(/\./g, '')}.com.br`, phone: phone(r), is_active: i % 9 !== 4,
      }
    },
  }],
}

const ITEM_TYPE = { PRODUCT: 'Produto', SERVICE: 'Serviço' }

const produtos: PageConfig = {
  path: '/produtos-servicos', group: 'Comercial', title: 'Produtos e serviços', perm: 'catalog.view',
  description: 'Catálogo com preços, margens e controle de estoque.',
  actions: [{ label: 'Novo item', perm: 'catalog.manage', primary: true }],
  sources: [{
    id: 'items', label: 'Itens', endpoint: '/catalog/items/',
    searchPlaceholder: 'Buscar por nome, código ou marca',
    filters: [{ param: 'item_type', label: 'Produtos e serviços', options: opts(ITEM_TYPE) }, activeFilter],
    detailHref: (r) => `/produtos-servicos/${r.id}`,
    columns: [
      { key: 'name', label: 'Item', primary: true, render: (r) => <Cell title={r.name} sub={[r.internal_code, r.brand].filter(Boolean).join(' · ')} /> },
      { key: 'item_type', label: 'Tipo', render: (r) => <span className={`chip chip--${r.item_type === 'SERVICE' ? 'accent' : 'plain'}`}>{r.item_type_display}</span> },
      { key: 'billing_type_display', label: 'Cobrança' },
      { key: 'sale_price', label: 'Preço', align: 'right', render: money('sale_price') },
      { key: 'real_margin_percentage', label: 'Margem', align: 'right', render: (r) => r.real_margin_percentage == null ? '—' : <span className="num">{Number(r.real_margin_percentage).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</span> },
      { key: 'is_active', label: 'Status', render: active },
    ],
    mockCount: 36,
    mock: (i) => {
      const r = rand(i + 90)
      const service = i % 3 === 0
      const price = Number(service ? amount(r, 120, 900) : amount(r, 35, 2800))
      return {
        id: uuid(i, 3), name: service ? services[i % services.length] : products[i % products.length],
        internal_code: `${service ? 'SRV' : 'PRD'}-${String(100 + i)}`, brand: service ? '' : pick(r, ['Intelbras', 'TP-Link', 'Kingston', 'Logitech', 'APC']),
        item_type: service ? 'SERVICE' : 'PRODUCT', item_type_display: service ? 'Serviço' : 'Produto',
        billing_type_display: service && i % 2 ? 'Recorrente' : 'Avulso',
        sale_price: price.toFixed(2), real_margin_percentage: (service ? 60 + r() * 30 : 18 + r() * 25).toFixed(1), is_active: i % 13 !== 5,
      }
    },
  }],
}

const QUOTE_STATUS = { DRAFT: 'Rascunho', APPROVED: 'Aprovado', CONVERTED: 'Convertido em receita', CANCELLED: 'Cancelado' }

const orcamentos: PageConfig = {
  path: '/orcamentos', group: 'Comercial', title: 'Orçamentos', perm: 'quotes.view',
  description: 'Monte propostas comerciais e gere a receita em Contas a receber.',
  actions: [{ label: 'Novo orçamento', perm: 'quotes.manage', primary: true }],
  sources: [{
    id: 'quotes', label: 'Orçamentos', endpoint: '/quotes/',
    searchPlaceholder: 'Buscar por título ou cliente',
    filters: [statusFilter(QUOTE_STATUS)],
    detailHref: (r) => `/orcamentos/${r.id}`,
    columns: [
      { key: 'title', label: 'Título', primary: true, render: (r) => <Cell title={r.title} sub={r.payment_method_display} /> },
      { key: 'customer_name', label: 'Cliente' },
      { key: 'valid_until', label: 'Válido até', render: (r) => fmtDate(r.valid_until) },
      { key: 'total_amount', label: 'Total', align: 'right', render: money('total_amount') },
      { key: 'status', label: 'Status', render: status() },
      { key: 'docs', label: 'Documentos', render: (r) => <QuoteDocs row={r} /> },
      { key: 'downloads', label: 'Baixar', render: (r) => <QuoteDownloads row={r} /> },
    ],
    mock: (i) => {
      const r = rand(i + 130)
      const st = pick(r, ['DRAFT', 'DRAFT', 'APPROVED', 'CONVERTED', 'CONVERTED', 'CANCELLED'] as const)
      const pm = pick(r, Object.keys(PAYMENT)) as keyof typeof PAYMENT
      const converted = st === 'CONVERTED'
      // Receita gerada → às vezes já tem boleto (com PIX embutido, como o Inter/Efí devolvem) e NFS-e emitida.
      const charged = converted && r() < 0.7
      const withPix = charged && r() < 0.75
      const issued = converted && r() < 0.5
      return {
        id: uuid(i, 4), title: pick(r, [...services, ...products]).toUpperCase(), customer_name: pick(r, companies),
        valid_until: isoDay(10 - i), total_amount: amount(r, 150, 9800), status: st, status_display: QUOTE_STATUS[st],
        payment_method_display: PAYMENT[pm],
        receivable_id: converted ? uuid(i, 40) : null,
        accepted_at: converted || st === 'APPROVED' ? isoDateTime(-i, r) : null, accepted_name: 'Cliente',
        nfse_issues: issued ? [{ id: uuid(i, 41), status: 'ISSUED', has_xml: true, invoice_number: String(800 + i) }] : [],
        _charges: charged ? [{
          id: uuid(i, 42), kind: 'boleto', status: 'open', status_display: 'Em aberto', provider: 'efi', provider_display: 'Efí',
          digitable_line: '00190.00009 01234.567890 12345.678901 1 99990000012345', pdf_url: 'demo',
          pix_copy_paste: withPix ? '00020126580014BR.GOV.BCB.PIX0136demo-pix-ficticio' : '',
        }] : [],
      }
    },
  }],
}

const CONTRACT_STATUS = { DRAFT: 'Rascunho', APPROVED: 'Aprovado', ACTIVE: 'Ativo', PAUSED: 'Pausado', CANCELLED: 'Cancelado' }

const contratos: PageConfig = {
  path: '/contratos', group: 'Comercial', title: 'Contratos', perm: 'contracts.view',
  description: 'Contratos recorrentes com cobrança, reajuste e assinatura digital.',
  actions: [{ label: 'Novo contrato', perm: 'contracts.manage', primary: true }],
  sources: [{
    id: 'contracts', label: 'Contratos', endpoint: '/contracts/',
    searchPlaceholder: 'Buscar por número, título ou cliente',
    filters: [statusFilter(CONTRACT_STATUS)],
    detailHref: (r) => `/contratos/${r.id}`,
    emptyText: 'Nenhum contrato cadastrado ainda.',
    columns: [
      { key: 'title', label: 'Contrato', primary: true, render: (r) => <Cell title={r.title} sub={r.number ? `Nº ${r.number}` : undefined} /> },
      { key: 'customer_name', label: 'Cliente' },
      { key: 'billing_cycle_display', label: 'Ciclo' },
      { key: 'next_billing_date', label: 'Próx. cobrança', render: (r) => fmtDate(r.next_billing_date) },
      { key: 'total_amount', label: 'Valor', align: 'right', render: money('total_amount') },
      { key: 'signed', label: 'Assinatura', render: (r) => r.signed_at ? <span className="muted">{fmtDate(r.signed_at)}</span> : <span className="muted">Pendente</span> },
      { key: 'status', label: 'Status', render: status() },
    ],
    mockCount: 18,
    mock: (i) => {
      const r = rand(i + 170)
      const st = pick(r, ['ACTIVE', 'ACTIVE', 'ACTIVE', 'PAUSED', 'DRAFT', 'CANCELLED'] as const)
      return {
        id: uuid(i, 5), number: `2026/${String(i + 1).padStart(3, '0')}`, title: pick(r, ['Suporte mensal', 'Monitoramento de câmeras', 'Gestão de rede', 'Backup gerenciado']),
        customer_name: companies[i % companies.length], billing_cycle_display: pick(r, ['Mensal', 'Mensal', 'Trimestral', 'Anual']),
        next_billing_date: st === 'ACTIVE' ? isoDay(int(r, 1, 30)) : null, total_amount: amount(r, 350, 4200),
        signed_at: st === 'DRAFT' ? null : isoDateTime(-int(r, 20, 300), r), status: st, status_display: CONTRACT_STATUS[st],
      }
    },
  }],
}

// ---------- Compras e estoque ----------

const SEFAZ_STATUS = {
  DETECTED: 'Detectado', WAITING_XML: 'Aguardando XML', XML_AVAILABLE: 'XML disponível', READY_TO_IMPORT: 'Pronto para importar',
  IMPORTED: 'Importado', ERROR: 'Erro', CANCELLED: 'Cancelado', REVIEW_REQUIRED: 'Revisão necessária',
}
const IMPORT_STATUS = {
  PENDING: 'Pendente', SUPPLIER_PENDING: 'Fornecedor pendente', ITEM_MAPPING_PENDING: 'Itens a mapear', READY: 'Pronto',
  IMPORTED: 'Importado', IGNORED: 'Ignorado', ERROR: 'Erro',
}

const documentos: PageConfig = {
  path: '/fiscal/documentos', group: 'Compras e estoque', title: 'Documentos fiscais', perm: 'fiscal.view',
  description: 'Notas de entrada captadas na SEFAZ e XMLs importados para virar entrada de estoque.',
  actions: [{ label: 'Enviar XML', perm: 'purchases.manage', primary: true }],
  sources: [
    {
      id: 'sefaz', label: 'Captadas na SEFAZ', endpoint: '/fiscal/documents/',
      searchPlaceholder: 'Buscar por emitente, CNPJ ou chave',
      filters: [statusFilter(SEFAZ_STATUS)],
      detailHref: (r) => `/fiscal/documentos/${r.id}`,
      columns: [
        { key: 'issuer_name', label: 'Emitente', primary: true, render: (r) => <Cell title={r.issuer_name} sub={r.issuer_cnpj} /> },
        { key: 'document_type_display', label: 'Tipo' },
        { key: 'issued_at', label: 'Emissão', render: (r) => fmtDate(r.issued_at) },
        { key: 'total_amount', label: 'Valor', align: 'right', render: money('total_amount') },
        { key: 'manifestation_status_display', label: 'Manifestação', render: (r) => <span className="muted">{r.manifestation_status_display || '—'}</span> },
        { key: 'status', label: 'Status', render: status() },
      ],
      mock: (i) => {
        const r = rand(i + 210)
        const st = pick(r, ['IMPORTED', 'IMPORTED', 'IMPORTED', 'WAITING_XML', 'READY_TO_IMPORT', 'ERROR'] as const)
        return {
          id: uuid(i, 6), issuer_name: pick(r, suppliers).toUpperCase(), issuer_cnpj: cnpj(r), document_type_display: pick(r, ['NF-e completa', 'Resumo NF-e']),
          issued_at: isoDateTime(-i * 2, r), total_amount: amount(r, 90, 8200),
          manifestation_status_display: pick(r, ['Ciência enviada', 'Confirmada', 'Sem manifestação']), status: st, status_display: SEFAZ_STATUS[st],
        }
      },
    },
    {
      id: 'imports', label: 'Importações de XML', endpoint: '/purchases/fiscal-documents/',
      searchPlaceholder: 'Buscar por número, emitente ou chave',
      filters: [statusFilter(IMPORT_STATUS)],
      columns: [
        { key: 'document_number', label: 'Nota', primary: true, render: (r) => <Cell title={`NF ${r.document_number}${r.series ? `-${r.series}` : ''}`} sub={r.source_display} /> },
        { key: 'issuer_legal_name', label: 'Emitente', render: (r) => <Cell title={r.supplier_name || r.issuer_legal_name} sub={r.issuer_tax_id} /> },
        { key: 'issue_date', label: 'Emissão', render: (r) => fmtDate(r.issue_date) },
        { key: 'total_amount', label: 'Total', align: 'right', render: money('total_amount') },
        { key: 'status', label: 'Status', render: status() },
      ],
      mockCount: 24,
      mock: (i) => {
        const r = rand(i + 250)
        const st = pick(r, ['IMPORTED', 'IMPORTED', 'ITEM_MAPPING_PENDING', 'READY', 'IGNORED'] as const)
        const sup = pick(r, suppliers)
        return {
          id: uuid(i, 7), document_number: String(int(r, 10000, 99999)), series: '1', source_display: pick(r, ['SEFAZ', 'Upload de XML']),
          supplier_name: sup, issuer_legal_name: sup, issuer_tax_id: cnpj(r), issue_date: isoDay(-i * 3),
          total_amount: amount(r, 150, 9000), status: st, status_display: IMPORT_STATUS[st],
        }
      },
    },
  ],
}

const NFSE_STATUS = { PENDING: 'Pendente', QUEUED: 'Na fila', ISSUED: 'Emitida', ERROR: 'Erro', SKIPPED: 'Ignorada' }

const nfse: PageConfig = {
  path: '/fiscal/nfse', group: 'Compras e estoque', title: 'NFS-e emitidas', perm: 'fiscal.view',
  description: 'Notas de serviço geradas a partir de receitas, orçamentos e contratos.',
  sources: [{
    id: 'nfse', label: 'NFS-e', endpoint: '/fiscal/nfse/',
    searchPlaceholder: 'Buscar por número, cliente ou descrição',
    filters: [statusFilter(NFSE_STATUS)],
    emptyText: 'Nenhuma NFS-e emitida ainda.',
    columns: [
      { key: 'invoice_number', label: 'Número', primary: true, render: (r) => <Cell title={r.invoice_number ? `Nº ${r.invoice_number}` : 'Sem número'} sub={r.environment === 'production' ? 'Produção' : r.environment ? 'Homologação' : undefined} /> },
      { key: 'customer_name', label: 'Cliente', render: (r) => <Cell title={r.customer_name} sub={r.description} /> },
      { key: 'competence_date', label: 'Competência', render: (r) => fmtDate(r.competence_date) },
      { key: 'issued_at', label: 'Emitida em', render: (r) => fmtDateTime(r.issued_at) },
      { key: 'amount', label: 'Valor', align: 'right', render: money('amount') },
      { key: 'status', label: 'Status', render: (r) => <span title={r.error_message || undefined}><StatusBadge value={r.status} label={r.status_display} /></span> },
    ],
    mockCount: 22,
    mock: (i) => {
      const r = rand(i + 290)
      const st = pick(r, ['ISSUED', 'ISSUED', 'ISSUED', 'QUEUED', 'ERROR'] as const)
      return {
        id: uuid(i, 8), invoice_number: st === 'ISSUED' ? String(1200 + i) : null, environment: 'production',
        customer_name: pick(r, companies), description: pick(r, services), competence_date: isoDay(-i * 2),
        issued_at: st === 'ISSUED' ? isoDateTime(-i * 2, r) : null, amount: amount(r, 150, 4800), status: st, status_display: NFSE_STATUS[st],
        error_message: st === 'ERROR' ? 'Código de tributação inválido para o município.' : '',
      }
    },
  }],
}

const codigos: PageConfig = {
  path: '/fiscal/codigos-tributacao', group: 'Compras e estoque', title: 'Códigos NFS-e', perm: 'fiscal.view',
  description: 'Códigos de tributação de serviço usados na emissão de NFS-e.',
  actions: [{ label: 'Novo código', perm: 'fiscal.manage', primary: true }],
  sources: [{
    id: 'tax-codes', label: 'Códigos', endpoint: '/fiscal/tax-codes/',
    searchPlaceholder: 'Buscar por código ou nome',
    filters: [activeFilter],
    columns: [
      { key: 'formatted_code', label: 'Código', primary: true, render: (r) => <span className="mono strong">{r.formatted_code || r.code}</span> },
      { key: 'name', label: 'Descrição', render: (r) => <Cell title={r.name} sub={r.label !== r.name ? r.label : undefined} /> },
      { key: 'updated_at', label: 'Atualizado', render: (r) => fmtDate(r.updated_at) },
      { key: 'is_active', label: 'Status', render: active },
    ],
    mockCount: 6,
    mock: (i) => {
      const codes = [
        ['01.07.01', 'Suporte técnico em informática'], ['01.03.01', 'Processamento e armazenamento de dados'],
        ['14.01.01', 'Manutenção de máquinas e equipamentos'], ['01.06.01', 'Assessoria e consultoria em informática'],
        ['07.02.01', 'Execução de obras de instalação'], ['11.02.01', 'Vigilância e monitoramento'],
      ]
      return { id: uuid(i, 9), formatted_code: codes[i][0], name: codes[i][1], label: codes[i][1], updated_at: isoDay(-i * 30), is_active: i !== 5 }
    },
  }],
}

const ENTRY_STATUS = { DRAFT: 'Rascunho', PENDING_MAPPING: 'Mapeamento pendente', CONFIRMED: 'Confirmada', CANCELLED: 'Cancelada' }

const entradas: PageConfig = {
  path: '/compras/entradas', group: 'Compras e estoque', title: 'Entradas', perm: 'purchases.view',
  description: 'Entradas de compra que alimentam o estoque e geram contas a pagar.',
  actions: [{ label: 'Nova entrada', perm: 'purchases.manage', primary: true }],
  sources: [{
    id: 'entries', label: 'Entradas', endpoint: '/purchases/entries/',
    searchPlaceholder: 'Buscar por número, fornecedor ou chave',
    filters: [statusFilter(ENTRY_STATUS)],
    detailHref: (r) => `/compras/entradas/${r.id}`,
    columns: [
      { key: 'document_number', label: 'Documento', primary: true, render: (r) => <Cell title={r.document_number ? `NF ${r.document_number}${r.document_series ? `-${r.document_series}` : ''}` : 'Sem número'} sub={r.source_display} /> },
      { key: 'supplier_name', label: 'Fornecedor' },
      { key: 'entry_date', label: 'Entrada', render: (r) => fmtDate(r.entry_date) },
      { key: 'items', label: 'Itens', align: 'right', render: (r) => <span className="num">{Array.isArray(r.items) ? r.items.length : '—'}</span> },
      { key: 'total_amount', label: 'Total', align: 'right', render: money('total_amount') },
      { key: 'status', label: 'Status', render: status() },
    ],
    mock: (i) => {
      const r = rand(i + 330)
      const st = pick(r, ['CONFIRMED', 'CONFIRMED', 'CONFIRMED', 'PENDING_MAPPING', 'DRAFT', 'CANCELLED'] as const)
      return {
        id: uuid(i, 10), document_number: String(int(r, 10000, 99999)), document_series: '1', source_display: pick(r, ['XML', 'SEFAZ', 'Manual']),
        supplier_name: pick(r, suppliers), entry_date: isoDay(-i * 2), items: Array.from({ length: int(r, 1, 9) }),
        total_amount: amount(r, 120, 9500), status: st, status_display: ENTRY_STATUS[st],
      }
    },
  }],
}

const MOVEMENT = {
  PURCHASE_ENTRY: 'Entrada de compra', SALE_OUTPUT: 'Saída por venda', INTERNAL_USE: 'Uso interno', LOAN_OUTPUT: 'Empréstimo',
  RETURN: 'Devolução', POSITIVE_ADJUSTMENT: 'Ajuste positivo', NEGATIVE_ADJUSTMENT: 'Ajuste negativo', TRANSFER: 'Transferência',
}
const OUTGOING = new Set(['SALE_OUTPUT', 'INTERNAL_USE', 'LOAN_OUTPUT', 'NEGATIVE_ADJUSTMENT'])

const estoque: PageConfig = {
  path: '/estoque', group: 'Compras e estoque', title: 'Estoque', perm: 'inventory.view',
  description: 'Saldo por item e local, e o histórico de movimentações.',
  sources: [
    {
      id: 'balances', label: 'Saldos', endpoint: '/inventory/balances/', paginated: false,
      searchPlaceholder: 'Buscar por item ou local',
      columns: [
        { key: 'catalog_item_name', label: 'Item', primary: true, render: (r) => <b>{r.catalog_item_name}</b> },
        { key: 'stock_location_name', label: 'Local' },
        { key: 'quantity', label: 'Quantidade', align: 'right', render: (r) => <span className={`num strong ${Number(r.quantity) <= 0 ? 'neg' : ''}`}>{fmtQty(r.quantity)}</span> },
      ],
      mockCount: 28,
      mock: (i) => {
        const r = rand(i + 370)
        return { id: uuid(i, 11), catalog_item_name: products[i % products.length], stock_location_name: i % 4 === 0 ? 'Depósito técnico' : 'Estoque principal', quantity: String(int(r, -1, 60)) }
      },
    },
    {
      id: 'movements', label: 'Movimentações', endpoint: '/inventory/movements/',
      searchPlaceholder: 'Buscar por item ou observação',
      filters: [{ param: 'movement_type', label: 'Todos os tipos', options: opts(MOVEMENT) }],
      columns: [
        { key: 'occurred_at', label: 'Data', render: (r) => fmtDateTime(r.occurred_at) },
        { key: 'catalog_item_name', label: 'Item', primary: true, render: (r) => <Cell title={r.catalog_item_name} sub={r.stock_location_name} /> },
        { key: 'movement_type_display', label: 'Tipo' },
        { key: 'quantity', label: 'Qtd.', align: 'right', render: (r) => { const out = OUTGOING.has(r.movement_type); return <span className={`num strong ${out ? 'neg' : 'pos'}`}>{out ? '−' : '+'}{fmtQty(Math.abs(Number(r.quantity)))} {r.stock_unit_code}</span> } },
        { key: 'total_cost', label: 'Custo', align: 'right', render: money('total_cost') },
      ],
      mock: (i) => {
        const r = rand(i + 410)
        const t = pick(r, ['PURCHASE_ENTRY', 'PURCHASE_ENTRY', 'SALE_OUTPUT', 'INTERNAL_USE', 'POSITIVE_ADJUSTMENT'] as const)
        const q = int(r, 1, 12)
        const cost = Number(amount(r, 20, 600))
        return {
          id: uuid(i, 12), occurred_at: isoDateTime(-i, r), catalog_item_name: pick(r, products), stock_location_name: 'Estoque principal',
          movement_type: t, movement_type_display: MOVEMENT[t], quantity: String(q), stock_unit_code: 'UN', total_cost: (q * cost).toFixed(2),
        }
      },
    },
  ],
}

// ---------- Financeiro ----------

const RECEIVABLE_STATUS = { DRAFT: 'Rascunho', PENDING: 'Pendente', PARTIALLY_PAID: 'Recebido parcial', PAID: 'Recebida', CANCELLED: 'Cancelada' }
const RECEIVABLE_ORIGIN = { MANUAL: 'Manual', QUOTE: 'Orçamento', CONTRACT: 'Contrato' }

const receber: PageConfig = {
  path: '/financeiro/contas-a-receber', group: 'Financeiro', title: 'Contas a receber', perm: 'receivables.view',
  description: 'Crie receitas, emita PIX e boleto, e registre recebimentos. Orçamentos também geram receitas por aqui.',
  actions: [{ label: 'Nova receita', perm: 'receivables.manage', primary: true, to: '/financeiro/contas-a-receber/nova' }],
  sources: [{
    id: 'receivables', label: 'Receitas', endpoint: '/receivables/',
    searchPlaceholder: 'Buscar por descrição, documento ou cliente',
    filters: [statusFilter(RECEIVABLE_STATUS), { param: 'origin', label: 'Todas as origens', options: opts(RECEIVABLE_ORIGIN) }],
    detailTo: (r) => `/financeiro/contas-a-receber/${r.id}`,
    columns: [
      { key: 'first_due_date', label: 'Vencimento', render: (r) => fmtDate(r.first_due_date) },
      { key: 'description', label: 'Descrição', primary: true, render: (r) => <Cell title={r.description} sub={r.source_quote_title || r.source_contract_title || r.document_number} /> },
      { key: 'customer_name', label: 'Cliente' },
      { key: 'origin_display', label: 'Origem', render: (r) => <span className="chip chip--plain">{r.origin_display}</span> },
      { key: 'total_amount', label: 'Valor', align: 'right', render: (r) => <Cell title={<span className="num">{fmtMoney(r.total_amount)}</span>} sub={(r.installment_count ?? 1) > 1 ? `${r.installment_count} parcelas` : undefined} /> },
      { key: 'outstanding_amount', label: 'Saldo', align: 'right', render: (r) => <span className={`num ${Number(r.outstanding_amount) > 0 ? 'strong' : 'muted'}`}>{fmtMoney(r.outstanding_amount)}</span> },
      { key: 'status', label: 'Status', render: status() },
      { key: 'docs', label: 'Documentos', render: (r) => <ReceivableDocs row={r} /> },
      { key: 'downloads', label: 'Baixar', render: (r) => <ReceivableDownloads row={r} /> },
    ],
    mock: (i) => {
      const r = rand(i + 450)
      const st = pick(r, ['PENDING', 'PENDING', 'PAID', 'PAID', 'PARTIALLY_PAID', 'CANCELLED'] as const)
      const origin = pick(r, ['QUOTE', 'QUOTE', 'CONTRACT', 'MANUAL'] as const)
      const total = Number(amount(r, 120, 6400))
      const n = pick(r, [1, 1, 1, 2, 3])
      const out = st === 'PAID' || st === 'CANCELLED' ? 0 : st === 'PARTIALLY_PAID' ? total / n : total
      return {
        id: uuid(i, 13), first_due_date: isoDay(i - 12), description: pick(r, services), document_number: `REC-${2000 + i}`,
        customer_name: pick(r, companies), origin, origin_display: RECEIVABLE_ORIGIN[origin], installment_count: n,
        total_amount: total.toFixed(2), outstanding_amount: out.toFixed(2), status: st, status_display: RECEIVABLE_STATUS[st],
        source_quote: origin === 'QUOTE' ? uuid(i, 4) : null,
        nfse_issues: r() < 0.3 ? [{ id: uuid(i, 43), status: 'ISSUED', has_xml: true, invoice_number: String(900 + i) }] : [],
        _charges: st !== 'CANCELLED' && r() < 0.6 ? [{
          id: uuid(i, 44), kind: 'boleto', status: 'open', provider: 'inter', provider_display: 'Banco Inter', pdf_url: 'demo',
          digitable_line: '07790.00116 12345.678901 23456.789012 3 99990000012345', pix_copy_paste: r() < 0.8 ? '00020126580014BR.GOV.BCB.PIX0136demo-pix-ficticio' : '',
        }] : [],
      }
    },
  }],
}

const PAYABLE_STATUS = { DRAFT: 'Rascunho', PENDING: 'Pendente', PARTIALLY_PAID: 'Pago parcial', PAID: 'Paga', CANCELLED: 'Cancelada', REVERSED: 'Estornada' }
const PAYABLE_ORIGIN = { MANUAL: 'Manual', PURCHASE: 'Compra', TAX: 'Imposto', PAYROLL: 'Folha', RECURRENCE: 'Recorrência', IMPORT: 'Importação' }

const pagar: PageConfig = {
  path: '/financeiro/contas-a-pagar', group: 'Financeiro', title: 'Contas a pagar', perm: 'payables.view',
  description: 'Despesas de compras, folha, impostos e recorrências, com baixa e estorno.',
  actions: [{ label: 'Nova despesa', perm: 'payables.manage', primary: true, to: '/financeiro/contas-a-pagar/nova' }],
  sources: [{
    id: 'payables', label: 'Despesas', endpoint: '/payables/',
    searchPlaceholder: 'Buscar por descrição, documento ou fornecedor',
    filters: [statusFilter(PAYABLE_STATUS), { param: 'origin', label: 'Todas as origens', options: opts(PAYABLE_ORIGIN) }],
    detailTo: (r) => `/financeiro/contas-a-pagar/${r.id}`,
    columns: [
      { key: 'first_due_date', label: 'Vencimento', render: (r) => fmtDate(r.first_due_date) },
      { key: 'description', label: 'Descrição', primary: true, render: (r) => <Cell title={r.description} sub={r.category_name} /> },
      { key: 'party', label: 'Fornecedor', render: (r) => r.supplier_name || r.employee_name || <span className="muted">Sem contraparte</span> },
      { key: 'origin_display', label: 'Origem', render: (r) => <span className="chip chip--plain">{r.origin_display}</span> },
      { key: 'total_amount', label: 'Valor', align: 'right', render: money('total_amount') },
      { key: 'outstanding_amount', label: 'Saldo', align: 'right', render: (r) => <span className={`num ${Number(r.outstanding_amount) > 0 ? 'strong' : 'muted'}`}>{fmtMoney(r.outstanding_amount)}</span> },
      { key: 'status', label: 'Status', render: status() },
      { key: 'docs', label: 'Documentos', render: (r) => <PayableDocs row={r} /> },
      { key: 'downloads', label: 'Baixar', render: (r) => <PayableDownloads row={r} /> },
    ],
    mock: (i) => {
      const r = rand(i + 490)
      const st = pick(r, ['PENDING', 'PENDING', 'PENDING', 'PAID', 'PAID', 'PARTIALLY_PAID'] as const)
      const origin = pick(r, ['PURCHASE', 'PURCHASE', 'RECURRENCE', 'PAYROLL', 'TAX', 'MANUAL'] as const)
      const total = Number(amount(r, 80, 7200))
      const payroll = origin === 'PAYROLL'
      return {
        id: uuid(i, 14), first_due_date: isoDay(i - 15),
        description: payroll ? `Salário ${pick(r, people)} · 1ª quinzena` : origin === 'PURCHASE' ? `NF ${int(r, 10000, 99999)} · ${pick(r, products)}` : pick(r, ['Aluguel da sede', 'Conta de energia', 'Link de internet', 'DAS Simples Nacional', 'Honorários contábeis']),
        category_name: payroll ? 'Folha de pagamento' : origin === 'TAX' ? 'Impostos' : origin === 'PURCHASE' ? 'Compras' : 'Despesas fixas',
        supplier_name: payroll ? '' : pick(r, suppliers), employee_name: payroll ? pick(r, people) : '',
        origin, origin_display: PAYABLE_ORIGIN[origin], total_amount: total.toFixed(2),
        source_purchase_entry: origin === 'PURCHASE' ? uuid(i, 10) : null, document_number: origin === 'PURCHASE' ? String(int(r, 10000, 99999)) : '',
        _attachments: origin === 'RECURRENCE' || (origin === 'PURCHASE' && r() < 0.4) ? [{ name: 'boleto.pdf', file_url: 'demo' }] : [],
        outstanding_amount: (st === 'PAID' ? 0 : st === 'PARTIALLY_PAID' ? total / 2 : total).toFixed(2), status: st, status_display: PAYABLE_STATUS[st],
      }
    },
  }],
}

const MATCH = { UNMATCHED: 'Pendente', MATCHED: 'Conciliado', IGNORED: 'Ignorado' }

const tesouraria: PageConfig = {
  path: '/financeiro/tesouraria', group: 'Financeiro', title: 'Tesouraria', perm: 'treasury.view',
  description: 'Saldos, extrato e conciliação das contas bancárias. Inter e Efí atualizam sozinhos a cada 10 minutos.',
  actions: [{ label: 'Nova conta bancária', perm: 'treasury.manage', primary: true }],
  sources: [
    {
      id: 'statements', label: 'Extrato e conciliação', endpoint: '/treasury/statements/',
      searchPlaceholder: 'Buscar por descrição, contraparte ou documento',
      filters: [
        { param: 'match_status', label: 'Toda conciliação', options: opts(MATCH) },
        { param: 'direction', label: 'Entradas e saídas', options: opts({ CREDIT: 'Entradas', DEBIT: 'Saídas' }) },
      ],
      columns: [
        { key: 'occurred_on', label: 'Data', render: (r) => fmtDate(r.occurred_on || r.posted_at) },
        { key: 'bank_account_name', label: 'Conta' },
        { key: 'description', label: 'Descrição', primary: true, render: (r) => <Cell title={r.description} sub={r.counterpart || r.matched_label} /> },
        { key: 'amount', label: 'Valor', align: 'right', render: (r) => { const c = r.direction === 'CREDIT'; return <span className={`num strong ${c ? 'pos' : 'neg'}`}>{c ? '+' : '−'} {fmtMoney(Math.abs(Number(r.amount)))}</span> } },
        { key: 'match_status', label: 'Conciliação', render: (r) => <StatusBadge value={r.match_status} label={r.match_status_display} /> },
      ],
      mock: (i) => {
        const r = rand(i + 530)
        const credit = r() < 0.45
        const st = pick(r, ['UNMATCHED', 'MATCHED', 'MATCHED', 'IGNORED'] as const)
        return {
          id: uuid(i, 15), occurred_on: isoDay(-Math.floor(i / 3)), bank_account_name: pick(r, ['Banco Inter', 'Efí']),
          description: credit ? 'PIX recebido' : pick(r, ['Compra no débito', 'Pagamento de boleto', 'Tarifa bancária', 'PIX enviado']),
          counterpart: credit ? pick(r, companies) : pick(r, suppliers), direction: credit ? 'CREDIT' : 'DEBIT',
          amount: amount(r, 12, 4200), match_status: st, match_status_display: MATCH[st],
        }
      },
    },
    {
      id: 'accounts', label: 'Contas bancárias', endpoint: '/treasury/accounts/',
      searchPlaceholder: 'Buscar por nome ou banco',
      columns: [
        { key: 'name', label: 'Conta', primary: true, render: (r) => <Cell title={r.name} sub={r.is_default ? 'Padrão' : r.kind_display} /> },
        { key: 'provider_display', label: 'Origem' },
        { key: 'bank', label: 'Banco / dados', render: (r) => <span className="mono muted">{[r.bank_code, [r.agency, [r.account_number, r.account_digit].filter(Boolean).join('-')].filter(Boolean).join(' · ')].filter(Boolean).join(' · ') || '—'}</span> },
        { key: 'current_balance', label: 'Saldo', align: 'right', render: (r) => <Cell title={<span className="num">{fmtMoney(r.current_balance)}</span>} sub={r.balance_updated_at ? `Atualizado ${fmtDateTime(r.balance_updated_at)}` : 'Aguardando sincronização'} /> },
        { key: 'unmatched_count', label: 'Conciliar', align: 'right', render: (r) => r.unmatched_count ? <span className="chip chip--warn">{r.unmatched_count} pendente(s)</span> : <span className="muted">Em dia</span> },
        { key: 'is_active', label: 'Status', render: active },
      ],
      mockCount: 3,
      mock: (i) => {
        const r = rand(i + 570)
        const a = [['Banco Inter', 'Banco Inter', '077'], ['Efí', 'Efí', '364'], ['Conta PJ Manual', 'Manual', '341']][i]
        return {
          id: uuid(i, 16), name: a[0], provider_display: a[1], bank_code: a[2], agency: '0001', account_number: String(int(r, 100000, 999999)), account_digit: String(int(r, 0, 9)),
          kind_display: 'Conta corrente', is_default: i === 0, current_balance: i === 2 ? '0.00' : amount(r, 800, 9000),
          balance_updated_at: i === 2 ? null : isoDateTime(0, r), unmatched_count: i === 2 ? 0 : int(r, 3, 40), is_active: true,
        }
      },
    },
  ],
}

// ---------- Administração ----------

const funcionarios: PageConfig = {
  path: '/funcionarios', group: 'Administração', title: 'Funcionários', perm: 'employees.view',
  description: 'Equipe, salários, adiantamentos e geração da folha em contas a pagar.',
  actions: [{ label: 'Novo funcionário', perm: 'employees.manage', primary: true }],
  sources: [{
    id: 'employees', label: 'Funcionários', endpoint: '/employees/',
    searchPlaceholder: 'Buscar por nome, CPF ou e-mail',
    detailHref: (r) => `/funcionarios/${r.id}`,
    columns: [
      { key: 'full_name', label: 'Funcionário', primary: true, render: (r) => <Cell title={r.full_name} sub={r.email} /> },
      { key: 'tax_id', label: 'CPF', render: (r) => <span className="mono">{r.tax_id || '—'}</span> },
      { key: 'pay_frequency_display', label: 'Pagamento', render: (r) => <Cell title={r.pay_frequency_display} sub={r.pay_day ? `Dia ${r.pay_day}${r.second_pay_day ? ` e ${r.second_pay_day}` : ''}` : undefined} /> },
      { key: 'current_salary', label: 'Salário', align: 'right', render: (r) => <span className="num">{fmtMoney(r.current_salary ?? r.salary_amount)}</span> },
      { key: 'hire_date', label: 'Admissão', render: (r) => fmtDate(r.hire_date) },
      { key: 'is_active', label: 'Status', render: active },
    ],
    mockCount: 6,
    mock: (i) => {
      const r = rand(i + 610)
      const name = people[i]
      return {
        id: uuid(i, 17), full_name: name, email: `${slug(name)}@empresademo.com.br`, tax_id: cpf(r),
        pay_frequency_display: i % 2 ? 'Mensal' : 'Quinzenal', pay_day: 5, second_pay_day: i % 2 ? null : 20,
        current_salary: amount(r, 1800, 5200), hire_date: isoDay(-int(r, 90, 1400)), is_active: i !== 4,
      }
    },
  }],
}

const usuarios: PageConfig = {
  path: '/usuarios', group: 'Administração', title: 'Usuários', perm: 'users.view',
  description: 'Quem acessa o SUMAD, com papel e perfil de acesso.',
  actions: [{ label: 'Novo usuário', perm: 'users.manage', primary: true }],
  sources: [{
    id: 'users', label: 'Usuários', endpoint: '/users/',
    searchPlaceholder: 'Buscar por nome ou e-mail',
    columns: [
      { key: 'name', label: 'Usuário', primary: true, render: (r) => <Cell title={r.full_name || r.name || r.username} sub={r.email} /> },
      { key: 'role_display', label: 'Papel', render: (r) => <span className="chip chip--accent">{r.role_display}</span> },
      { key: 'access_profile', label: 'Perfil de acesso', render: (r) => r.access_profile_detail?.name ?? <span className="muted">—</span> },
      { key: 'last_login', label: 'Último acesso', render: (r) => fmtDateTime(r.last_login) },
      { key: 'is_active', label: 'Status', render: active },
    ],
    mockCount: 5,
    mock: (i) => {
      const r = rand(i + 650)
      const name = people[i + 3]
      const role = ['Administrador', 'Financeiro', 'Comercial', 'Técnico', 'Contabilidade'][i]
      return {
        id: uuid(i, 18), full_name: name, email: `${slug(name)}@empresademo.com.br`, role_display: role,
        access_profile_detail: { name: role }, last_login: i === 4 ? null : isoDateTime(-int(r, 0, 9), r), is_active: i !== 4,
      }
    },
  }],
}

const perfis: PageConfig = {
  path: '/usuarios/perfis', group: 'Administração', title: 'Perfis de acesso', perm: 'access_profiles.view',
  description: 'Conjuntos de permissões atribuídos aos usuários.',
  actions: [{ label: 'Novo perfil', perm: 'access_profiles.manage', primary: true }],
  sources: [{
    id: 'profiles', label: 'Perfis', endpoint: '/access-profiles/',
    searchPlaceholder: 'Buscar perfil',
    columns: [
      { key: 'name', label: 'Perfil', primary: true, render: (r) => <Cell title={r.name} sub={r.description} /> },
      { key: 'permissions', label: 'Permissões', align: 'right', render: (r) => <span className="num">{Array.isArray(r.permissions) ? r.permissions.length : '—'}</span> },
      { key: 'users_count', label: 'Usuários', align: 'right', render: (r) => <span className="num">{r.users_count ?? '—'}</span> },
      { key: 'is_system', label: 'Tipo', render: (r) => <span className={`chip ${r.is_system ? 'chip--plain' : 'chip--accent'}`}>{r.is_system ? 'Sistema' : 'Personalizado'}</span> },
      { key: 'is_active', label: 'Status', render: active },
    ],
    mockCount: 6,
    mock: (i) => {
      const p = [
        ['Administrador', 'Acesso total à organização', 33, true], ['Financeiro', 'Contas, tesouraria e relatórios', 14, true],
        ['Comercial', 'Clientes, orçamentos e contratos', 10, true], ['Técnico', 'Estoque e ordens de serviço', 6, true],
        ['Contabilidade', 'Leitura fiscal e financeira', 8, true], ['Recepção', 'Cadastro de clientes', 3, false],
      ][i] as [string, string, number, boolean]
      return { id: uuid(i, 19), name: p[0], description: p[1], permissions: Array.from({ length: p[2] }), users_count: i < 3 ? 1 : 0, is_system: p[3], is_active: true }
    },
  }],
}

export const pages: PageConfig[] = [
  clientes, fornecedores, produtos, orcamentos, contratos,
  documentos, nfse, codigos, entradas, estoque,
  receber, pagar, tesouraria,
  funcionarios, usuarios, perfis,
]
