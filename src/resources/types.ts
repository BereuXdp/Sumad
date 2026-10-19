import type { ReactNode } from 'react'

// Linha crua da API. Cada tela lê só os campos que declara nas colunas.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>

export type Column = {
  key: string
  label: string
  render?: (row: Row) => ReactNode
  align?: 'right'
  /** Coluna de destaque: vira o título do card no mobile. */
  primary?: boolean
  width?: string
}

export type Filter = {
  param: string
  label: string
  options: { value: string; label: string }[]
}

export type ListSource = {
  id: string
  label: string
  endpoint: string
  /** false para endpoints que devolvem array puro (ex.: inventory/balances). */
  paginated?: boolean
  searchPlaceholder?: string
  filters?: Filter[]
  columns: Column[]
  /** Linha fictícia para o modo demonstração. */
  mock: (i: number) => Row
  mockCount?: number
  /** Rota de detalhe no SUMAD atual (ainda não reconstruída aqui). */
  detailHref?: (row: Row) => string
  /** Rota de detalhe já reconstruída neste app (tem prioridade sobre detailHref). */
  detailTo?: (row: Row) => string
  emptyText?: string
}

export type PageConfig = {
  path: string
  group: string
  title: string
  description: string
  perm: string
  actions?: { label: string; perm?: string; primary?: boolean; to?: string }[]
  sources: ListSource[]
}
