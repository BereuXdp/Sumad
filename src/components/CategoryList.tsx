import { AnimatePresence, motion } from 'motion/react'
import { ease } from './Card'
import type { FinanceCategory as CategoryRow } from '../api/types'
import { money, n } from '../format'

export function CategoryList({ rows, tone }: { rows: CategoryRow[]; tone: 'in' | 'out' }) {
  if (!rows.length) return <p className="empty">Nada previsto no período.</p>
  return (
    <ul className="cat-list">
      <AnimatePresence initial={false}>
        {rows.map((r, i) => {
          const pct = n(r.percentage)
          const done = n(r.forecast) ? (n(r.actual) / n(r.forecast)) * 100 : 0
          return (
            <motion.li
              key={r.name}
              layout
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease, delay: 0.3 + i * 0.07 }}
            >
              <div className="cat-list__top">
                <div>
                  <b>{r.name}</b>
                  <small>{r.count} título(s) · realizado {money(n(r.actual))}</small>
                </div>
                <div className="cat-list__value">
                  <b>{money(n(r.forecast))}</b>
                  <small>{pct.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</small>
                </div>
              </div>
              <div className={`cat-track cat-track--${tone}`}>
                <motion.div
                  className="cat-track__forecast"
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 1, ease, delay: 0.4 + i * 0.07 }}
                >
                  <motion.div
                    className="cat-track__actual"
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, done)}%` }}
                    transition={{ duration: 0.9, ease, delay: 0.7 + i * 0.07 }}
                  />
                </motion.div>
              </div>
            </motion.li>
          )
        })}
      </AnimatePresence>
    </ul>
  )
}
