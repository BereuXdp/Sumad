# Mapa do SUMAD atual

Levantado em 16/10/2026 a partir de https://sumad.devmais.com (usuário logado).
Só registra estrutura e contratos de API — nenhum dado real de cliente.

## Stack atual

- Frontend: Next.js (App Router + Turbopack)
- Backend: Django REST em `/api/v1/` com schema OpenAPI em `/api/v1/schema/`
- Auth: sessão + cookie HttpOnly. Fluxo: `GET auth/csrf/` → `POST auth/login/` → `GET auth/me/`. Logout em `POST auth/logout/`.
- Multi-organização: logo em `organizations/public/{id}/logo/`, dados em `organizations/current/`.

## Menu (rotas do frontend → endpoints)

| Grupo | Tela | Rota | API principal |
|---|---|---|---|
| Visão geral | Dashboard | `/dashboard` | `dashboard/finance/?date_from&date_to` |
| Comercial | Clientes | `/clientes` | `customers/` (+ addresses, contacts, activate/deactivate) |
| | Fornecedores | `/fornecedores` | `suppliers/` |
| | Produtos e serviços | `/produtos-servicos` | `catalog/items/`, `catalog/categories/`, `catalog/units/` |
| | Orçamentos | `/orcamentos` | `quotes/` (pdf, clone, send-email/whatsapp, generate-receivable, issue-nfse, link público) |
| | Contratos | `/contratos` | `contracts/` (templates, indexes, activate/pause/resume/cancel, assinatura pública com OTP) |
| Compras e estoque | Documentos fiscais | `/fiscal/documentos` | `fiscal/documents/`, `purchases/fiscal-documents/` |
| | NFS-e emitidas | `/fiscal/nfse` | `fiscal/nfse/` |
| | Códigos NFS-e | `/fiscal/codigos-tributacao` | `fiscal/tax-codes/` |
| | Entradas | `/compras/entradas` | `purchases/entries/` (confirm, cancel, generate-payables) |
| | Estoque | `/estoque` | `inventory/balances/`, `inventory/movements/`, `inventory/locations/` |
| Financeiro | Contas a receber | `/financeiro/contas-a-receber` | `receivables/` (installments, receive, charge PIX/boleto, reverse) |
| | Contas a pagar | `/financeiro/contas-a-pagar` | `payables/` (installments, pay, recurrences, categories, cost-centers) |
| | Tesouraria | `/financeiro/tesouraria` | `treasury/accounts/`, `treasury/statements/` (match, ignore, auto-match), `treasury/charges/` |
| Administração | Funcionários | `/funcionarios` | `employees/` (debits, salaries, generate-payroll) |
| | Usuários | `/usuarios` | `users/` |
| | Perfis de acesso | `/usuarios/perfis` | `access-profiles/` |
| | Relatórios | — | sem rota ativa no menu |
| Sistema | Integrações | `/integracoes` | `integrations/banks/` (Inter, Efí), `integrations/email/` |
| | Configurações | `/organizacao` | `organizations/current/` |

## Dashboard — contrato de `GET dashboard/finance/`

Valores monetários vêm como **string decimal** (`"52739.37"`).

```ts
type Money = string

type FinanceDashboard = {
  date_from: string            // 'YYYY-MM-DD'
  date_to: string
  bucket: 'day' | string       // granularidade da série
  income:  Totals
  expense: Totals
  result:  { budgeted: Money; forecast: Money; actual: Money }
  attention: {
    payable_overdue_amount: Money;    payable_overdue_count: number
    receivable_overdue_amount: Money; receivable_overdue_count: number
    payable_due_today_amount: Money;  payable_due_today_count: number
    receivable_due_today_amount: Money; receivable_due_today_count: number
  }
  series: {
    period_start: string; label: string
    income_forecast: Money; income_actual: Money
    expense_forecast: Money; expense_actual: Money
  }[]
  income_by_category:  CategoryRow[]
  expense_by_category: CategoryRow[]
  upcoming_receivables: Installment[]   // em aberto no período
  upcoming_payables:    Installment[]
  overdue_receivables:  Installment[]   // situação de hoje, ignora o filtro
  overdue_payables:     Installment[]
}

type Totals = {
  budgeted: Money; budgeted_count: number
  forecast: Money; forecast_count: number
  actual: Money;   actual_count: number
  open_amount: Money; open_count: number
}
type CategoryRow = { name: string; forecast: Money; actual: Money; count: number; percentage: string }
type Installment = {
  id: string; parent_id: string        // parent_id = id do título (rota /financeiro/contas-a-.../{parent_id})
  description: string; party_name: string
  due_date: string; amount: Money
  status: 'OVERDUE' | string
}
```

### Blocos da tela atual

1. Cabeçalho: data por extenso, saudação, período atual. Ações: **Nova conta a receber** e **Nova conta a pagar**.
2. Filtro de período: Este mês · Mês anterior · Trimestre · Ano · Voltar ao mês corrente.
3. KPIs: Resultado realizado (com o previsto), Resultado orçado, Receitas (previsto e em aberto), Despesas (previsto e em aberto).
4. Gráfico "Resultado no período": previsto × realizado por dia. Acima da linha = sobra, abaixo = déficit.
5. Orçado × previsto × realizado, separado em receitas e despesas.
6. Atenção: A receber vencido, A pagar vencido, Recebe hoje, Paga hoje (valor e nº de parcelas).
7. Receitas e despesas por categoria, com % e realizado.
8. Listas: A receber no período, A pagar no período, Recebimentos em atraso, Pagamentos em atraso, com status (Vencido, Vence hoje, Pendente) e link "Abrir".

## Padrões das telas de lista

- Cabeçalho com breadcrumb (grupo › tela), título, descrição curta e botões de ação no topo.
- Filtros em painel (contador de filtros ativos) com os botões Filtrar e Limpar.
- Tabela com coluna de STATUS em badge e coluna AÇÕES.
- Rodapé com "N item(s) encontrado(s)" e paginação.
- Status vistos: Rascunho, Pendente, Recebido parcial, Recebida/Pago, Cancelado, Vencido, Vence hoje, Aprovado, Convertido em receita.
