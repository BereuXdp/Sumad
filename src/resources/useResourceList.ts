import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { Paginated } from '../api/types'
import { useAuth } from '../auth'
import { demoDb } from '../api/demoDb'
import type { ListSource, Row } from './types'

export const PAGE_SIZE = 20

type Query = { page: number; search: string; filters: Record<string, string> }

const matches = (row: Row, search: string) => {
  if (!search) return true
  const q = search.toLowerCase()
  return Object.values(row).some((v) => (typeof v === 'string' || typeof v === 'number') && String(v).toLowerCase().includes(q))
}

// Filtra/pagina no cliente: usado no modo demo e em endpoints sem paginação.
function local(rows: Row[], { page, search, filters }: Query): Paginated<Row> {
  const hit = rows.filter((r) => matches(r, search) && Object.entries(filters).every(([k, v]) => !v || String(r[k]) === v))
  const start = (page - 1) * PAGE_SIZE
  return { count: hit.length, next: null, previous: null, results: hit.slice(start, start + PAGE_SIZE) }
}

export function useResourceList(source: ListSource, query: Query) {
  const { mode } = useAuth()
  const [data, setData] = useState<Paginated<Row> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [nonce, setNonce] = useState(0)

  const filtersKey = JSON.stringify(query.filters)

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true)
    setError(null)

    const run = async (): Promise<Paginated<Row>> => {
      if (mode === 'demo') {
        await new Promise((r) => setTimeout(r, 250))
        // Semeia com os dados fictícios da tela; registros criados/editados no demo aparecem aqui.
        const rows = demoDb.all(source.endpoint, () => Array.from({ length: source.mockCount ?? 47 }, (_, i) => source.mock(i)))
        return local(rows, query)
      }
      const active = Object.fromEntries(Object.entries(query.filters).filter(([, v]) => v))
      if (source.paginated === false) {
        const all = await api<Row[]>(source.endpoint, { query: active, signal: ctrl.signal })
        return local(all, { ...query, filters: {} })
      }
      return api<Paginated<Row>>(source.endpoint, {
        query: { page: query.page, page_size: PAGE_SIZE, search: query.search || undefined, ...active },
        signal: ctrl.signal,
      })
    }

    run()
      .then((d) => { if (!ctrl.signal.aborted) setData(d) })
      .catch((e: Error) => { if (e.name !== 'AbortError') setError(e) })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false) })
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, source, query.page, query.search, filtersKey, nonce])

  return { data, loading, error, reload: () => setNonce((x) => x + 1) }
}
