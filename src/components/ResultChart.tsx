import { useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ease } from './Card'
import type { FinanceSeriesPoint } from '../api/types'
import { money, moneyCompact, n } from '../format'

const H = 260
const PAD = { t: 16, r: 12, b: 30, l: 64 }

type Pt = [number, number]

// Curva monotônica (Fritsch–Carlson): suave como na referência, sem "passar do ponto" entre valores.
function monotonePath(pts: Pt[]) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : ''
  const dx = pts.slice(1).map((p, i) => p[0] - pts[i][0])
  const s = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / dx[i])
  const t = pts.map((_, i) => {
    if (i === 0) return s[0]
    if (i === pts.length - 1) return s[i - 1]
    return s[i - 1] * s[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / s[i - 1] + (dx[i] + 2 * dx[i - 1]) / s[i])
  })
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const h = dx[i] / 3
    d += ` C${pts[i][0] + h},${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`
  }
  return d
}

function niceTicks(min: number, max: number, count = 4) {
  const span = max - min || 1
  const raw = span / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= raw)!
  const lo = Math.floor(min / step) * step
  const hi = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 100) / 100)
  return ticks
}

const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Resultado acumulado no período (receitas − despesas). Linha cheia = realizado até hoje; tracejada = previsto.
export function ResultChart({ series }: { series: FinanceSeriesPoint[] }) {
  const wrap = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  const [hover, setHover] = useState<number | null>(null)

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(el)
    setW(el.getBoundingClientRect().width)
    return () => ro.disconnect()
  }, [])

  const today = todayIso()
  let accF = 0
  let accA = 0
  const rows = series.map((s) => {
    const inA = n(s.income_actual), outA = n(s.expense_actual)
    const inF = n(s.income_forecast), outF = n(s.expense_forecast)
    accF += inF - outF
    accA += inA - outA
    return { label: s.label, start: s.period_start, inA, outA, inF, outF, forecast: accF, actual: s.period_start <= today ? accA : null }
  })

  const realized = rows.filter((r) => r.actual !== null)
  const lastActual = realized.at(-1)?.actual ?? 0
  const values = rows.flatMap((r) => (r.actual === null ? [r.forecast] : [r.forecast, r.actual]))
  const ticks = niceTicks(Math.min(0, ...values), Math.max(0, ...values))
  const yMin = ticks[0], yMax = ticks[ticks.length - 1]

  const iw = Math.max(0, w - PAD.l - PAD.r)
  const ih = H - PAD.t - PAD.b
  const x = (i: number) => PAD.l + (rows.length === 1 ? iw / 2 : (i / (rows.length - 1)) * iw)
  const y = (v: number) => PAD.t + ih - ((v - yMin) / (yMax - yMin || 1)) * ih
  const zeroY = y(0)

  const actualPts: Pt[] = realized.map((r) => [x(rows.indexOf(r)), y(r.actual!)])
  const forecastPts: Pt[] = rows.map((r, i) => [x(i), y(r.forecast)])
  const actualLine = monotonePath(actualPts)
  const area = actualPts.length > 1
    ? `${actualLine} L${actualPts.at(-1)![0]},${zeroY} L${actualPts[0][0]},${zeroY} Z`
    : ''

  const every = Math.max(1, Math.ceil(rows.length / Math.max(2, Math.floor(iw / 56))))
  const showDots = iw / rows.length > 9

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const rel = (e.clientX - rect.left) / rect.width
    setHover(Math.max(0, Math.min(rows.length - 1, Math.round(rel * (rows.length - 1)))))
  }

  const cur = hover === null ? null : rows[hover]
  const curY = cur ? y(cur.actual ?? cur.forecast) : 0

  return (
    <div className="lc">
      <div className="lc__head">
        <div className="legend">
          <span><i className="lc-sw lc-sw--actual" />Realizado</span>
          <span><i className="lc-sw lc-sw--forecast" />Previsto</span>
        </div>
        <div className="lc__big">
          <motion.b
            key={lastActual}
            className={lastActual < 0 ? 'neg' : ''}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease }}
          >
            {lastActual >= 0 ? '+' : ''}{moneyCompact(lastActual)}
          </motion.b>
          <small>acumulado até hoje</small>
        </div>
      </div>

      <div className="lc__plot" ref={wrap} onPointerLeave={() => setHover(null)}>
        {w > 0 && (
          <svg width={w} height={H} role="img" aria-label="Resultado acumulado no período">
            <defs>
              <linearGradient id="lc-area" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.16" />
                <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {ticks.map((t) => (
              <g key={t}>
                <line
                  x1={PAD.l} x2={w - PAD.r} y1={y(t)} y2={y(t)}
                  stroke={t === 0 ? 'var(--ink-3)' : 'var(--line)'}
                  strokeOpacity={t === 0 ? 0.5 : 1}
                  strokeDasharray={t === 0 ? undefined : '4 6'}
                />
                <text x={PAD.l - 12} y={y(t)} dy="0.32em" textAnchor="end" className="lc__tick">
                  {t === 0 ? '0' : moneyCompact(t)}
                </text>
              </g>
            ))}

            {rows.map((r, i) => i % every === 0 && (
              <text key={r.start} x={x(i)} y={H - 8} textAnchor="middle" className={`lc__tick ${hover === i ? 'is-active' : ''}`}>
                {r.label}
              </text>
            ))}

            <motion.path
              d={monotonePath(forecastPts)}
              fill="none" stroke="var(--accent-2)" strokeWidth={2} strokeDasharray="5 6" strokeLinecap="round"
              initial={{ opacity: 0 }} animate={{ opacity: 0.9 }} transition={{ duration: 0.6, delay: 0.2 }}
            />

            {area && (
              <motion.path d={area} fill="url(#lc-area)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, delay: 0.6 }} />
            )}
            {actualLine && (
              <motion.path
                d={actualLine}
                fill="none" stroke="var(--accent)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.3, ease }}
              />
            )}

            {showDots && actualPts.map(([px, py], i) => (
              <motion.circle
                key={i} cx={px} cy={py} r={3.2}
                fill="var(--ink)" stroke="var(--surface)" strokeWidth={1.5}
                initial={{ scale: 0 }} animate={{ scale: 1 }}
                transition={{ delay: 0.4 + (i / actualPts.length) * 1.1, type: 'spring', stiffness: 500, damping: 22 }}
                style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
              />
            ))}

            {cur && hover !== null && (
              <g pointerEvents="none">
                <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} stroke="var(--accent)" strokeOpacity={0.25} />
                <motion.circle
                  key={hover}
                  cx={x(hover)} cy={curY} r={6}
                  fill="var(--surface)" stroke={cur.actual === null ? 'var(--accent-2)' : 'var(--accent)'} strokeWidth={3}
                  initial={{ scale: 0.4 }} animate={{ scale: 1 }}
                  style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                />
              </g>
            )}

            <rect
              x={PAD.l} y={0} width={iw} height={H - PAD.b} fill="transparent"
              onPointerMove={onMove} onPointerDown={onMove}
            />
          </svg>
        )}

        <AnimatePresence>
          {cur && hover !== null && (
            <motion.div
              className="tooltip lc-tooltip"
              style={{ left: x(hover), top: curY }}
              initial={{ opacity: 0, scale: 0.9, x: '-50%', y: 'calc(-100% - 10px)' }}
              animate={{
                opacity: 1, scale: 1, y: 'calc(-100% - 16px)',
                x: x(hover) < 140 ? '-12%' : x(hover) > w - 140 ? '-88%' : '-50%',
              }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.15 }}
            >
              <strong className={(cur.actual ?? cur.forecast) < 0 ? 'neg' : ''}>
                {money(cur.actual ?? cur.forecast)}
              </strong>
              <span className="lc-tooltip__date">{cur.label} · {cur.actual === null ? 'previsto' : 'realizado'}</span>
              <div className="tt-row"><span>Receitas</span><b>{money(cur.actual === null ? cur.inF : cur.inA)}</b></div>
              <div className="tt-row"><span>Despesas</span><b>{money(cur.actual === null ? cur.outF : cur.outA)}</b></div>
              {cur.actual !== null && <div className="tt-row"><span>Previsto acum.</span><b>{money(cur.forecast)}</b></div>}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
