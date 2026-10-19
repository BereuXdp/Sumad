import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { AlertTriangle, Bell, Plus, RefreshCw, RotateCcw, Search, Target, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { useAuth } from '../auth'
import { useFinanceDashboard } from '../useFinanceDashboard'
import { longToday, money, n, periodRange, type PeriodKey } from '../format'
import { Card, ease, gridVariants } from '../components/Card'
import { KpiCard } from '../components/KpiCard'
import { ResultChart } from '../components/ResultChart'
import { BudgetCompare } from '../components/BudgetCompare'
import { Attention } from '../components/Attention'
import { CategoryList } from '../components/CategoryList'
import { InstallmentTabs } from '../components/InstallmentTabs'
import { Segmented } from '../components/Segmented'
import { DateRangeFilter, type DateRange } from '../components/DateRangeFilter'
import { Link } from 'react-router-dom'

const periods: { value: PeriodKey; label: string }[] = [
  { value: 'mes', label: 'Este mês' },
  { value: 'anterior', label: 'Mês anterior' },
  { value: 'trimestre', label: 'Trimestre' },
  { value: 'ano', label: 'Ano' },
]

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

const rangeLabel = (from: string, to: string) => {
  const f = (iso: string, year: boolean) =>
    new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) }).replace('.', '')
  return `Caixa de ${f(from, false)} a ${f(to, true)}`
}

const pct = (a: string, b: string) => (n(b) ? (n(a) / n(b)) * 100 : 0)

function Skeleton() {
  return (
    <div className="grid" aria-busy="true" aria-label="Carregando dashboard">
      {[3, 3, 3, 3, 8, 4, 4, 4, 4, 12].map((span, i) => (
        <div key={i} className={`card skeleton span-${span}`} style={{ height: span === 3 ? 160 : span === 12 ? 320 : 360 }} />
      ))}
    </div>
  )
}

export function Dashboard() {
  const { user, can, mode } = useAuth()
  const [period, setPeriod] = useState<PeriodKey | 'custom'>('mes')
  const [custom, setCustom] = useState<DateRange>(() => periodRange('mes'))
  const range = useMemo(() => (period === 'custom' ? custom : periodRange(period)), [period, custom])
  const { data: d, loading, error, reload } = useFinanceDashboard(range.date_from, range.date_to)
  const firstName = user?.first_name || user?.name?.split(' ')[0] || ''

  return (
    <main className="main">
      <motion.header
        className="topbar"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease }}
      >
        <div>
          <p className="eyebrow">
            {longToday(new Date())}
            {mode === 'demo' && <span className="demo-chip">Demonstração · dados fictícios</span>}
          </p>
          <h1>{greeting()}{firstName && <>, <strong>{firstName}</strong></>}</h1>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={range.date_from + range.date_to}
              className="topbar__sub"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
            >
              {rangeLabel(range.date_from, range.date_to)}.{period === 'mes' && ' O mês corrente abre por padrão.'}
            </motion.p>
          </AnimatePresence>
        </div>
        <div className="topbar__actions">
          <motion.button className="icon-btn" aria-label="Buscar" whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.92 }}>
            <Search size={18} />
          </motion.button>
          <motion.button className="icon-btn" aria-label="Notificações" whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.92 }}>
            <Bell size={18} />
          </motion.button>
          {can('payables.manage') && (
            <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} style={{ display: 'inline-flex' }}>
              <Link to="/financeiro/contas-a-pagar/nova" className="btn btn--ghost"><Plus size={16} /> <span>Conta a pagar</span></Link>
            </motion.span>
          )}
          {can('receivables.manage') && (
            <motion.span whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} style={{ display: 'inline-flex' }}>
              <Link to="/financeiro/contas-a-receber/nova" className="btn btn--primary"><Plus size={16} /> <span>Conta a receber</span></Link>
            </motion.span>
          )}
        </div>
      </motion.header>

      <div className="period-bar">
        <Segmented id="period" options={periods} value={period as PeriodKey} onChange={setPeriod} />
        <DateRangeFilter
          value={range}
          active={period === 'custom'}
          onApply={(r) => { setCustom(r); setPeriod('custom') }}
        />
        <AnimatePresence>
          {period !== 'mes' && (
            <motion.button
              className="link"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -8 }}
              onClick={() => setPeriod('mes')}
            >
              <RotateCcw size={14} /> Voltar ao mês corrente
            </motion.button>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {loading && d && (
            <motion.span className="loading-chip" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <RefreshCw size={13} className="spin" /> Atualizando
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      {error && (
        <motion.div className="card error-card" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <AlertTriangle size={20} />
          <div>
            <b>Não foi possível carregar o dashboard.</b>
            <p>{error.message}</p>
          </div>
          <button className="btn btn--ghost" onClick={reload}><RefreshCw size={15} /> Tentar de novo</button>
        </motion.div>
      )}

      {!d && !error && <Skeleton />}

      {d && (
        <motion.div
          className="grid"
          variants={gridVariants}
          initial="hidden"
          animate="show"
          style={{ opacity: loading ? 0.6 : 1, transition: 'opacity .2s' }}
        >
          <KpiCard
            tone="hero"
            label="Resultado realizado"
            icon={<Wallet size={16} />}
            value={n(d.result.actual)}
            meta={<>Previsto {money(n(d.result.forecast))}</>}
          />
          <KpiCard
            label="Resultado orçado"
            icon={<Target size={16} />}
            value={n(d.result.budgeted)}
            meta="Orçamentos aprovados menos recorrências"
          />
          <KpiCard
            label="Receitas"
            icon={<TrendingUp size={16} />}
            value={n(d.income.actual)}
            progress={pct(d.income.actual, d.income.forecast)}
            meta={<>Previsto {money(n(d.income.forecast))} · em aberto {money(n(d.income.open_amount))}</>}
          />
          <KpiCard
            label="Despesas"
            icon={<TrendingDown size={16} />}
            value={n(d.expense.actual)}
            progress={pct(d.expense.actual, d.expense.forecast)}
            meta={<>Previsto {money(n(d.expense.forecast))} · em aberto {money(n(d.expense.open_amount))}</>}
          />

          <Card
            className="span-8"
            title="Resultado no período"
            subtitle="Receitas menos despesas, acumulado ao longo do período. Previsto usa o valor original das parcelas; realizado é o que entrou e saiu do caixa, sem estornos."
          >
            <ResultChart key={d.date_from + d.date_to} series={d.series} />
            <p className="footnote">Acima do zero: sobra. Abaixo: déficit.</p>
          </Card>

          <Card className="span-4" title="Atenção" subtitle="Situação de hoje, independente do período.">
            <Attention data={d.attention} />
          </Card>

          <Card
            className="span-4"
            title="Orçado, previsto e realizado"
            subtitle="Orçado de receita: orçamentos aprovados. Orçado de despesa: recorrências ativas."
          >
            <BudgetCompare income={d.income} expense={d.expense} />
          </Card>

          <Card className="span-4" title="Receitas por categoria" subtitle="Previsto pelo vencimento, com o realizado em cada linha.">
            <CategoryList key={`in-${d.date_from}-${d.date_to}`} rows={d.income_by_category} tone="in" />
          </Card>

          <Card className="span-4" title="Despesas por categoria" subtitle="Previsto pelo vencimento, com o realizado em cada linha.">
            <CategoryList key={`out-${d.date_from}-${d.date_to}`} rows={d.expense_by_category} tone="out" />
          </Card>

          <Card className="span-12" title="Parcelas">
            <InstallmentTabs data={d} />
          </Card>
        </motion.div>
      )}
    </main>
  )
}
