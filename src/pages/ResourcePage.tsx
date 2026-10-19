import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, Plus, RefreshCw, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { ease } from '../components/Card'
import { DataTable } from '../components/DataTable'
import { PageHeader } from '../components/PageHeader'
import { PAGE_SIZE, useResourceList } from '../resources/useResourceList'
import type { ListSource, PageConfig } from '../resources/types'

const LEGACY = 'https://sumad.devmais.com'

function useDebounced<T>(value: T, ms = 300) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return v
}

function SourceList({ source }: { source: ListSource }) {
  const { mode } = useAuth()
  const [page, setPage] = useState(1)
  const [term, setTerm] = useState('')
  const search = useDebounced(term.trim())
  const [filters, setFilters] = useState<Record<string, string>>({})
  const { data, loading, error, reload } = useResourceList(source, { page, search, filters })

  useEffect(() => setPage(1), [search, filters])

  const pages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1
  const activeFilters = Object.values(filters).filter(Boolean).length
  const detailHref = mode === 'api' && source.detailHref ? (r: Parameters<NonNullable<ListSource['detailHref']>>[0]) => LEGACY + source.detailHref!(r) : undefined

  return (
    <motion.section
      className="card list-card"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease }}
    >
      <div className="toolbar">
        <label className="search">
          <Search size={16} />
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={source.searchPlaceholder ?? 'Buscar'}
            aria-label="Buscar"
          />
          <AnimatePresence>
            {term && (
              <motion.button
                className="search__clear"
                aria-label="Limpar busca"
                onClick={() => setTerm('')}
                initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
              >
                <X size={14} />
              </motion.button>
            )}
          </AnimatePresence>
        </label>

        {source.filters?.map((f) => (
          <label key={f.param} className={`select ${filters[f.param] ? 'is-set' : ''}`}>
            <span className="sr-only">{f.label}</span>
            <select value={filters[f.param] ?? ''} onChange={(e) => setFilters((s) => ({ ...s, [f.param]: e.target.value }))}>
              <option value="">{f.label}</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
        ))}

        <AnimatePresence>
          {activeFilters > 0 && (
            <motion.button
              className="link"
              onClick={() => setFilters({})}
              initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -6 }}
            >
              Limpar filtros ({activeFilters})
            </motion.button>
          )}
        </AnimatePresence>

        <span className="toolbar__count">
          {loading && <RefreshCw size={13} className="spin" />}
          {data && `${data.count.toLocaleString('pt-BR')} registro(s)`}
        </span>
      </div>

      {error && (
        <div className="list-state list-state--error">
          <AlertTriangle size={22} />
          <p><b>Não foi possível carregar.</b> {error.message}</p>
          <button className="btn btn--ghost" onClick={reload}><RefreshCw size={15} /> Tentar de novo</button>
        </div>
      )}

      {!data && !error && (
        <div className="dt-skeleton">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton" style={{ animationDelay: `${i * 60}ms` }} />)}
        </div>
      )}

      {data && data.results.length === 0 && !error && (
        <motion.div className="list-state" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Inbox size={26} />
          <p>{search || activeFilters ? 'Nada encontrado com esses filtros.' : source.emptyText ?? 'Nenhum registro ainda.'}</p>
        </motion.div>
      )}

      {data && data.results.length > 0 && (
        <div style={{ opacity: loading ? 0.55 : 1, transition: 'opacity .2s' }}>
          <DataTable
            columns={source.columns}
            rows={data.results}
            animKey={`${page}|${search}|${JSON.stringify(filters)}`}
            detailHref={detailHref}
            detailTo={source.detailTo}
          />
        </div>
      )}

      {data && pages > 1 && (
        <nav className="pager" aria-label="Paginação">
          <button className="icon-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} aria-label="Página anterior">
            <ChevronLeft size={17} />
          </button>
          <span>Página <b>{page}</b> de {pages}</span>
          <button className="icon-btn" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} aria-label="Próxima página">
            <ChevronRight size={17} />
          </button>
        </nav>
      )}
    </motion.section>
  )
}

export function ResourcePage({ config }: { config: PageConfig }) {
  const { can } = useAuth()
  const [tab, setTab] = useState(config.sources[0].id)
  const source = config.sources.find((s) => s.id === tab) ?? config.sources[0]

  return (
    <main className="main">
      <PageHeader
        group={config.group}
        title={config.title}
        description={config.description}
        actions={config.actions?.filter((a) => !a.perm || can(a.perm)).map((a) => a.to ? (
          <Link key={a.label} to={a.to} className={`btn ${a.primary ? 'btn--primary' : 'btn--ghost'}`}>
            {a.primary && <Plus size={16} />} <span>{a.label}</span>
          </Link>
        ) : (
          <motion.button
            key={a.label}
            className={`btn ${a.primary ? 'btn--primary' : 'btn--ghost'}`}
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
            title="Formulário ainda não reconstruído"
          >
            {a.primary && <Plus size={16} />} <span>{a.label}</span>
          </motion.button>
        ))}
      />

      {config.sources.length > 1 && (
        <div className="tabs tabs--page" role="tablist">
          {config.sources.map((s) => (
            <button key={s.id} role="tab" aria-selected={s.id === tab} onClick={() => setTab(s.id)}>
              {s.label}
              {s.id === tab && <motion.span layoutId={`page-tab-${config.path}`} className="tabs__underline" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />}
            </button>
          ))}
        </div>
      )}

      <SourceList key={source.id} source={source} />
    </main>
  )
}
