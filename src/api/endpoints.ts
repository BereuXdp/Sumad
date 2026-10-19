import { api, ensureCsrf } from './client'
import type { CurrentUser, FinanceDashboard } from './types'

export const auth = {
  me: () => api<CurrentUser>('/auth/me/'),
  login: async (email: string, password: string) => {
    await ensureCsrf(true)
    return api<CurrentUser>('/auth/login/', { method: 'POST', body: { email, password } })
  },
  logout: () => api<{ detail: string }>('/auth/logout/', { method: 'POST' }),
}

export const dashboard = {
  finance: (date_from: string, date_to: string, signal?: AbortSignal) =>
    api<FinanceDashboard>('/dashboard/finance/', { query: { date_from, date_to }, signal }),
}
