import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CalendarRange, ChevronDown } from 'lucide-react'
import { isoDate } from '../finance/money'

export type DateRange = { date_from: string; date_to: string }

const shift = (days: number) => {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return isoDate(d)
}

const PRESETS: { label: string; range: () => DateRange }[] = [
  { label: 'Hoje', range: () => ({ date_from: shift(0), date_to: shift(0) }) },
  { label: 'Últimos 7 dias', range: () => ({ date_from: shift(-6), date_to: shift(0) }) },
  { label: 'Últimos 30 dias', range: () => ({ date_from: shift(-29), date_to: shift(0) }) },
  { label: 'Próximos 30 dias', range: () => ({ date_from: shift(0), date_to: shift(29) }) },
  { label: 'Últimos 90 dias', range: () => ({ date_from: shift(-89), date_to: shift(0) }) },
  {
    label: 'Ano até hoje',
    range: () => ({ date_from: `${new Date().getFullYear()}-01-01`, date_to: shift(0) }),
  },
]

const short = (iso: string) => iso.split('-').reverse().slice(0, 2).join('/')
const MAX_DAYS = 731

export function DateRangeFilter({ value, active, onApply }: {
  value: DateRange
  /** O período personalizado é o que está valendo no momento. */
  active: boolean
  onApply: (r: DateRange) => void
}) {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState(value.date_from)
  const [to, setTo] = useState(value.date_to)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    setFrom(value.date_from)
    setTo(value.date_to)
    const onDown = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, value])

  const days = from && to ? Math.round((new Date(to).getTime() - new Date(from).getTime()) / 864e5) + 1 : 0
  const error = !from || !to ? 'Informe as duas datas.'
    : from > to ? 'A data inicial precisa ser antes da final.'
    : days > MAX_DAYS ? 'Escolha um intervalo de até 2 anos.'
    : null

  const apply = (r: DateRange) => {
    onApply(r)
    setOpen(false)
  }

  return (
    <div className="drf" ref={ref}>
      <button
        className={`drf__trigger ${active ? 'is-active' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <CalendarRange size={15} />
        {active ? `${short(value.date_from)} – ${short(value.date_to)}` : 'Personalizado'}
        <motion.span animate={{ rotate: open ? 180 : 0 }} style={{ display: 'grid' }}><ChevronDown size={14} /></motion.span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            className="drf__pop"
            role="dialog"
            aria-label="Escolher período"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="drf__presets">
              {PRESETS.map((p) => (
                <button key={p.label} type="button" onClick={() => apply(p.range())}>{p.label}</button>
              ))}
            </div>
            <div className="drf__custom">
              <label>
                <span>De</span>
                <input type="date" className="in" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
              </label>
              <label>
                <span>Até</span>
                <input type="date" className="in" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
              </label>
              <AnimatePresence initial={false}>
                {error && (
                  <motion.small className="f__err" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                    {error}
                  </motion.small>
                )}
              </AnimatePresence>
              <button className="btn btn--primary" disabled={!!error} onClick={() => apply({ date_from: from, date_to: to })}>
                Aplicar{!error && days > 0 ? ` · ${days} dia${days > 1 ? 's' : ''}` : ''}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
