// Contas a receber e a pagar compartilham quase tudo: parcelas, baixa, estorno, cancelamento.
// Esta config concentra o que muda entre as duas (endpoints, rótulos e campos).

export type FinanceKind = 'receivable' | 'payable'

export type KindConfig = {
  kind: FinanceKind
  basePath: string
  endpoint: string
  title: string
  singular: string
  newLabel: string
  partyLabel: string
  partyField: 'customer' | 'supplier'
  partyNameField: 'customer_name' | 'supplier_name'
  partyEndpoint: string
  /** Baixa da parcela. */
  settle: {
    verb: string
    past: string
    listKey: 'receipts' | 'payments'
    dateField: 'received_at' | 'paid_at'
    endpoint: (installmentId: string) => string
    reverseEndpoint: (id: string) => string
    totalField: 'total_received' | 'total_paid'
    totalLabel: string
  }
  managePerm: string
}

export const KINDS: Record<FinanceKind, KindConfig> = {
  receivable: {
    kind: 'receivable',
    basePath: '/financeiro/contas-a-receber',
    endpoint: '/receivables/',
    title: 'Contas a receber',
    singular: 'Receita',
    newLabel: 'Nova receita',
    partyLabel: 'Cliente',
    partyField: 'customer',
    partyNameField: 'customer_name',
    partyEndpoint: '/customers/',
    settle: {
      verb: 'Receber',
      past: 'Recebimento',
      listKey: 'receipts',
      dateField: 'received_at',
      endpoint: (id) => `/receivables/installments/${id}/receive/`,
      reverseEndpoint: (id) => `/receivables/receipts/${id}/reverse/`,
      totalField: 'total_received',
      totalLabel: 'Total recebido',
    },
    managePerm: 'receivables.manage',
  },
  payable: {
    kind: 'payable',
    basePath: '/financeiro/contas-a-pagar',
    endpoint: '/payables/',
    title: 'Contas a pagar',
    singular: 'Despesa',
    newLabel: 'Nova despesa',
    partyLabel: 'Fornecedor',
    partyField: 'supplier',
    partyNameField: 'supplier_name',
    partyEndpoint: '/suppliers/',
    settle: {
      verb: 'Pagar',
      past: 'Pagamento',
      listKey: 'payments',
      dateField: 'paid_at',
      endpoint: (id) => `/payables/installments/${id}/pay/`,
      reverseEndpoint: (id) => `/payables/payments/${id}/reverse/`,
      totalField: 'total_paid',
      totalLabel: 'Total pago',
    },
    managePerm: 'payables.manage',
  },
}

// Formas aceitas na criação de receita (PaymentMethod9ecEnum) e na baixa (PaymentMethodC0aEnum).
export const PAYMENT_METHODS: Record<string, string> = {
  PIX: 'PIX', CASH: 'Dinheiro', BOLETO: 'Boleto', PAYMENT_LINK: 'Link de pagamento', BANK_TRANSFER: 'Transferência',
  CREDIT_CARD: 'Cartão de crédito', DEBIT_CARD: 'Cartão de débito', PERMUTA: 'Permuta', OTHER: 'Outro',
}
export const SETTLE_METHODS = ['PIX', 'BANK_TRANSFER', 'BOLETO', 'CASH', 'CREDIT_CARD', 'DEBIT_CARD', 'OTHER']

export const EDITABLE_STATUS = new Set(['DRAFT', 'PENDING'])
export const OPEN_INSTALLMENT = new Set(['PENDING', 'DUE_TODAY', 'OVERDUE', 'PARTIALLY_PAID'])
