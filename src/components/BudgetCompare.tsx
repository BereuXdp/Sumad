import { motion } from 'motion/react'
import { ease } from './Card'
import type { FinanceSide as Totals } from '../api/types'
import { money, n } from '../format'

const rows = [
  { key: 'budgeted', label: 'Orçado' },
  { key: 'forecast', label: 'Previsto' },
  { key: 'actual', label: 'Realizado' },
] as const

function Group({ title, totals, tone, delay }: { title: string; totals: Totals; tone: 'in' | 'out'; delay: number }) {
  const max = Math.max(1, ...rows.map((r) => n(totals[r.key])))
  return (
    <div className="bc-group">
      <p className="bc-group__title">
        <i className={`dot dot--${tone}`} />{title}
      </p>
      {rows.map((r, i) => {
        const v = n(totals[r.key])
        return (
          <div key={r.key} className="bc-row">
            <div className="bc-row__top">
              <span>{r.label}</span>
              <b>{money(v)}</b>
            </div>
            <div className="bc-track">
              <motion.div
                className={`bc-fill bc-fill--${tone} bc-fill--${r.key}`}
                initial={{ width: 0 }}
                animate={{ width: `${(v / max) * 100}%` }}
                transition={{ duration: 0.9, ease, delay: delay + i * 0.08 }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function BudgetCompare({ income, expense }: { income: Totals; expense: Totals }) {
  return (
    <div className="bc">
      <Group title="Receitas" totals={income} tone="in" delay={0.3} />
      <Group title="Despesas" totals={expense} tone="out" delay={0.5} />
    </div>
  )
}
