import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { useAuth } from '../auth'

// GET simples com fallback fictício no modo demonstração.
export function useApi<T>(path: string, mock: () => T) {
  const { mode } = useAuth()
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    setError(null)
    const run = mode === 'demo'
      ? new Promise<T>((r) => setTimeout(() => r(mock()), 250))
      : api<T>(path, { signal: ctrl.signal })
    run
      .then((d) => { if (!ctrl.signal.aborted) setData(d) })
      .catch((e: Error) => { if (e.name !== 'AbortError') setError(e) })
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, path, nonce])

  return { data, error, reload: () => setNonce((x) => x + 1) }
}

// Endpoints de "lista" que às vezes vêm paginados, às vezes como array, às vezes como objeto único.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const asList = <T,>(d: any): T[] => (Array.isArray(d) ? d : Array.isArray(d?.results) ? d.results : d ? [d] : [])
