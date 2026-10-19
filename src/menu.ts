import {
  Briefcase, LayoutGrid, Package, Settings, ShieldCheck, Wallet, type LucideIcon,
} from 'lucide-react'

export type MenuItem = { label: string; href: string; perm: string }

export type MenuGroup = {
  id: string
  label: string
  icon: LucideIcon
  items: MenuItem[]
}

// Espelha o menu do SUMAD atual (ver docs/mapa-sumad.md). `perm` vem de CurrentUser.permissions.
export const menu: MenuGroup[] = [
  {
    id: 'visao', label: 'Visão geral', icon: LayoutGrid,
    items: [{ label: 'Dashboard', href: '/dashboard', perm: 'dashboard.view' }],
  },
  {
    id: 'comercial', label: 'Comercial', icon: Briefcase,
    items: [
      { label: 'Clientes', href: '/clientes', perm: 'customers.view' },
      { label: 'Fornecedores', href: '/fornecedores', perm: 'suppliers.view' },
      { label: 'Produtos e serviços', href: '/produtos-servicos', perm: 'catalog.view' },
      { label: 'Orçamentos', href: '/orcamentos', perm: 'quotes.view' },
      { label: 'Contratos', href: '/contratos', perm: 'contracts.view' },
    ],
  },
  {
    id: 'compras', label: 'Compras e estoque', icon: Package,
    items: [
      { label: 'Documentos fiscais', href: '/fiscal/documentos', perm: 'fiscal.view' },
      { label: 'NFS-e emitidas', href: '/fiscal/nfse', perm: 'fiscal.view' },
      { label: 'Códigos NFS-e', href: '/fiscal/codigos-tributacao', perm: 'fiscal.view' },
      { label: 'Entradas', href: '/compras/entradas', perm: 'purchases.view' },
      { label: 'Estoque', href: '/estoque', perm: 'inventory.view' },
    ],
  },
  {
    id: 'financeiro', label: 'Financeiro', icon: Wallet,
    items: [
      { label: 'Contas a receber', href: '/financeiro/contas-a-receber', perm: 'receivables.view' },
      { label: 'Contas a pagar', href: '/financeiro/contas-a-pagar', perm: 'payables.view' },
      { label: 'Tesouraria', href: '/financeiro/tesouraria', perm: 'treasury.view' },
    ],
  },
  {
    id: 'admin', label: 'Administração', icon: ShieldCheck,
    items: [
      { label: 'Funcionários', href: '/funcionarios', perm: 'employees.view' },
      { label: 'Usuários', href: '/usuarios', perm: 'users.view' },
      { label: 'Perfis de acesso', href: '/usuarios/perfis', perm: 'access_profiles.view' },
    ],
  },
  {
    id: 'sistema', label: 'Sistema', icon: Settings,
    items: [
      { label: 'Integrações', href: '/integracoes', perm: 'integrations.view' },
      { label: 'Configurações', href: '/organizacao', perm: 'organization.view' },
    ],
  },
]
