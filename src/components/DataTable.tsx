import { motion } from 'motion/react'
import { useNavigate } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import type { Column, Row } from '../resources/types'

type Props = {
  columns: Column[]
  rows: Row[]
  /** Muda quando a página/filtro muda — reinicia a animação de entrada das linhas. */
  animKey: string
  detailHref?: (row: Row) => string
  /** Detalhe interno: a linha inteira fica clicável. */
  detailTo?: (row: Row) => string
}

const rowVariants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const } },
}

export function DataTable({ columns, rows, animKey, detailHref, detailTo }: Props) {
  const navigate = useNavigate()
  // Com detalhe interno a linha inteira é clicável; a coluna "Abrir" fica só para o link externo.
  const hasAction = !detailTo && !!detailHref
  return (
    <div className="dt-wrap">
      <table className="dt">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} style={{ width: c.width, textAlign: c.align }}>{c.label}</th>
            ))}
            {hasAction && <th aria-label="Ações" style={{ width: 70 }} />}
          </tr>
        </thead>
        <motion.tbody
          key={animKey}
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.025 } } }}
        >
          {rows.map((r, i) => (
            <motion.tr
              key={r.id ?? i}
              variants={rowVariants}
              className={detailTo ? 'is-link' : undefined}
              tabIndex={detailTo ? 0 : undefined}
              onKeyDown={detailTo ? (e) => { if (e.key === 'Enter') navigate(detailTo(r)) } : undefined}
              onClick={detailTo ? (e) => { if (!(e.target as HTMLElement).closest('a,button')) navigate(detailTo(r)) } : undefined}
            >
              {columns.map((c) => (
                <td key={c.key} data-label={c.label} data-primary={c.primary || undefined} style={{ textAlign: c.align }}>
                  {c.render ? c.render(r) : (r[c.key] ?? '—')}
                </td>
              ))}
              {hasAction && detailHref && (
                <td className="dt__action">
                  <a href={detailHref(r)} target="_blank" rel="noreferrer" title="Abrir no SUMAD atual">
                    Abrir <ArrowUpRight size={13} />
                  </a>
                </td>
              )}
            </motion.tr>
          ))}
        </motion.tbody>
      </table>
    </div>
  )
}

// Célula de duas linhas (título + subtítulo), padrão nas colunas principais.
export function Cell({ title, sub }: { title: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="cell2">
      <b>{title || '—'}</b>
      {sub && <small>{sub}</small>}
    </div>
  )
}
