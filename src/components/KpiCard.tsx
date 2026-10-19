import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { cardVariants, ease } from './Card'
import { Counter } from './Counter'
import { money } from '../format'

type Props = {
  label: string
  value: number
  meta: ReactNode
  /** 0–100: quanto do previsto já foi realizado */
  progress?: number
  tone?: 'hero' | 'default'
  icon?: ReactNode
}

export function KpiCard({ label, value, meta, progress, tone = 'default', icon }: Props) {
  const negative = value < 0
  return (
    <motion.section
      className={`card kpi span-3 ${tone === 'hero' ? 'kpi--hero' : ''}`}
      variants={cardVariants}
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 24 }}
    >
      <div className="kpi__label">
        {label}
        {icon && <span className="kpi__icon">{icon}</span>}
      </div>
      <span className={`kpi__value ${negative ? 'is-negative' : ''}`}>
        <Counter value={value} format={money} />
      </span>
      <span className="kpi__meta">{meta}</span>
      {progress !== undefined && (
        <div className="progress" aria-label={`${Math.round(progress)}% realizado`}>
          <motion.div
            className="progress__bar"
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            transition={{ duration: 1.1, ease, delay: 0.2 }}
          />
        </div>
      )}
    </motion.section>
  )
}
