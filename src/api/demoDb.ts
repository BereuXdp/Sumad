// "Banco" em memória do modo demonstração: as listas são semeadas com os dados fictícios
// de cada tela e as telas de criar/editar gravam aqui. Recarregar a página zera tudo.
import type { Row } from '../resources/types'

const tables = new Map<string, Map<string, Row>>()

function table(endpoint: string, seed?: () => Row[]) {
  let t = tables.get(endpoint)
  if (!t) {
    t = new Map((seed?.() ?? []).map((r) => [String(r.id), r]))
    tables.set(endpoint, t)
  }
  return t
}

export const demoDb = {
  all: (endpoint: string, seed?: () => Row[]) => [...table(endpoint, seed).values()],
  get: (endpoint: string, id: string, seed?: () => Row[]) => table(endpoint, seed).get(id),
  /** Novos registros entram no topo da lista. */
  insert(endpoint: string, row: Row) {
    const t = table(endpoint)
    const next = new Map<string, Row>([[String(row.id), row], ...t])
    tables.set(endpoint, next)
    return row
  },
  update(endpoint: string, row: Row) {
    table(endpoint).set(String(row.id), row)
    return row
  },
}

export const demoId = () =>
  'demo-' + Math.random().toString(16).slice(2, 10) + '-' + Date.now().toString(16)
