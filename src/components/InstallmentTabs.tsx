import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import type { FinanceDashboard } from '../api/types'
import { money, n, shortDate } from '../format'

const tabs = [
  { id: 'upcoming_receivables', label: 'A receber no período', hint: 'Parcelas em aberto com vencimento no intervalo.', href: '/financeiro/contas-a-receber' },
  { id: 'upcoming_payables', label: 'A pagar no período', hint: 'Parcelas em aberto com vencimento no intervalo.', href: '/financeiro/contas-a-pagar' },
  { id: 'overdue_receivables', label: 'Recebimentos em atraso', hint: 'Situação de hoje, independente do filtro de período.', href: '/financeiro/contas-a-receber' },
  { id: 'overdue_payables', label: 'Pagamentos em atraso', hint: 'Situação de hoje, independente do filtro de período.', href: '/financeiro/contas-a-pagar' },
] as const

type TabId = (typeof tabs)[number]['id']

const statusLabel: Record<string, string> = {
  OVERDUE: 'Vencido',
  DUE_TODAY: 'Vence hoje',
  PENDING: 'Pendente',
  PARTIALLY_PAID: 'Parcial',
  PAID: 'Pago',
  CANCELLED: 'Cancelado',
}

export function InstallmentTabs({ data }: { data: FinanceDashboard }) {
  const [tab, setTab] = useState<TabId>('upcoming_receivables')
  const current = tabs.find((t) => t.id === tab)!
  const rows = data[tab]

  return (
    <div>
      <div className="tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={t.id === tab} onClick={() => setTab(t.id)}>
            {t.label}
            <span className="tabs__count">{data[t.id].length}</span>
            {t.id === tab && <motion.span layoutId="tab-underline" className="tabs__underline" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
          </button>
        ))}
      </div>

      <div className="tabs__meta">
        <p>{current.hint}</p>
        <a href={current.href} onClick={(e) => e.preventDefault()} className="link">
          Ver todas <ArrowRight size={14} />
        </a>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.ul
          key={tab + data.date_from}
          className="inst-list"
          initial="hidden"
          animate="show"
          exit={{ opacity: 0, transition: { duration: 0.12 } }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}
        >
          {rows.length === 0 && <li className="empty">Nenhuma parcela aqui.</li>}
          {rows.map((r) => (
            <motion.li
              key={r.id}
              className="inst-row"
              variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
              whileHover={{ x: 4 }}
            >
              <time>{shortDate(r.due_date)}</time>
              <div className="inst-row__main">
                <b>{r.description}</b>
                <small>{r.party_name}</small>
              </div>
              <b className="inst-row__amount">{money(n(r.amount))}</b>
              <span className={`badge badge--${r.status.toLowerCase()}`}>{statusLabel[r.status] ?? r.status}</span>
              <a href={`${current.href}/${r.parent_id}`} onClick={(e) => e.preventDefault()} className="inst-row__open">
                Abrir
              </a>
            </motion.li>
          ))}
        </motion.ul>
      </AnimatePresence>
    </div>
  )
}
