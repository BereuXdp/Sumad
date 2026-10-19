import { useCallback, useEffect, useState } from 'react'
import { dashboard } from './api/endpoints'
import { mockDashboard } from './api/mock'
import type { FinanceDashboard } from './api/types'
import { useAuth } from './auth'

// Mantém o último resultado na tela enquanto o próximo período carrega.
export function useFinanceDashboard(date_from: string, date_to: string) {
  const { mode } = useAuth()
  const [data, setData] = useState<FinanceDashboard | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true)
    setError(null)
    const request =
      mode === 'demo'
        ? new Promise<FinanceDashboard>((resolve) => setTimeout(() => resolve(mockDashboard(date_from, date_to)), 350))
        : dashboard.finance(date_from, date_to, ctrl.signal)
    request
      .then((d) => { if (!ctrl.signal.aborted) setData(d) })
      .catch((e: Error) => { if (e.name !== 'AbortError') setError(e) })
      .finally(() => { if (!ctrl.signal.aborted) setLoading(false) })
    return () => ctrl.abort()
  }, [mode, date_from, date_to, nonce])

  const reload = useCallback(() => setNonce((x) => x + 1), [])
  return { data, loading, error, reload }
}
