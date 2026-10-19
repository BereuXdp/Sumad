// Tipos espelhando o schema OpenAPI em /api/v1/schema/.

export type Money = string // decimal em string: "52739.37"

export type RoleEnum = 'administrador' | 'financeiro' | 'comercial' | 'gestor' | 'tecnico' | 'contabilidade'

export type OrganizationSummary = {
  id: string
  name: string
  legal_name: string
  trade_name: string
  tax_id: string
  is_active: boolean
  has_logo: boolean
  logo_url: string
}

export type AccessProfileSummary = { id: string; name: string; slug: string; is_active: boolean; is_system: boolean }

export type CurrentUser = {
  id: string
  username: string
  email: string
  first_name: string
  last_name: string
  name: string
  role: RoleEnum
  role_display: string
  access_profile: AccessProfileSummary | null
  permissions: string[]
  organization: OrganizationSummary | null
  is_active: boolean
  is_superuser: boolean
}

export type FinanceSide = {
  budgeted: Money; budgeted_count: number
  forecast: Money; forecast_count: number
  actual: Money; actual_count: number
  open_amount: Money; open_count: number
}

export type FinanceSeriesPoint = {
  period_start: string; label: string
  income_forecast: Money; income_actual: Money
  expense_forecast: Money; expense_actual: Money
}

export type FinanceCategory = { name: string; forecast: Money; actual: Money; count: number; percentage: string }

export type InstallmentStatus = 'PENDING' | 'DUE_TODAY' | 'OVERDUE' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED'

export type FinanceMovement = {
  id: string; parent_id: string
  description: string; party_name: string
  due_date: string; amount: Money
  status: InstallmentStatus | (string & {})
}

export type FinanceDashboard = {
  date_from: string; date_to: string
  bucket: string
  income: FinanceSide
  expense: FinanceSide
  result: { budgeted: Money; forecast: Money; actual: Money }
  attention: {
    payable_overdue_amount: Money; payable_overdue_count: number
    receivable_overdue_amount: Money; receivable_overdue_count: number
    payable_due_today_amount: Money; payable_due_today_count: number
    receivable_due_today_amount: Money; receivable_due_today_count: number
  }
  series: FinanceSeriesPoint[]
  income_by_category: FinanceCategory[]
  expense_by_category: FinanceCategory[]
  upcoming_receivables: FinanceMovement[]
  upcoming_payables: FinanceMovement[]
  overdue_receivables: FinanceMovement[]
  overdue_payables: FinanceMovement[]
}

export type Paginated<T> = { count: number; next: string | null; previous: string | null; results: T[] }
