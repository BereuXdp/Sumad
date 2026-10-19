import { motion } from 'motion/react'
import { AlarmClock, ArrowDownLeft, ArrowUpRight, CalendarCheck } from 'lucide-react'
import type { FinanceDashboard } from '../api/types'
import { money, n } from '../format'
import { Counter } from './Counter'

export function Attention({ data }: { data: FinanceDashboard['attention'] }) {
  const tiles = [
    { label: 'A receber vencido', amount: data.receivable_overdue_amount, count: data.receivable_overdue_count, tone: 'warn', icon: ArrowDownLeft },
    { label: 'A pagar vencido', amount: data.payable_overdue_amount, count: data.payable_overdue_count, tone: 'danger', icon: ArrowUpRight },
    { label: 'Recebe hoje', amount: data.receivable_due_today_amount, count: data.receivable_due_today_count, tone: 'in', icon: CalendarCheck },
    { label: 'Paga hoje', amount: data.payable_due_today_amount, count: data.payable_due_today_count, tone: 'neutral', icon: AlarmClock },
  ]
  return (
    <div className="attention">
      {tiles.map((t, i) => {
        const Icon = t.icon
        return (
          <motion.button
            key={t.label}
            className={`att-tile att-tile--${t.tone}`}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ y: -3 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26, delay: 0.35 + i * 0.06 }}
          >
            <span className="att-tile__icon"><Icon size={16} /></span>
            <span className="att-tile__label">{t.label}</span>
            <b className="att-tile__value"><Counter value={n(t.amount)} format={money} /></b>
            <small>{t.count} parcela(s)</small>
          </motion.button>
        )
      })}
    </div>
  )
}
