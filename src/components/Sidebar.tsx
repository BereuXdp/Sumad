import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUpRight, LogOut } from 'lucide-react'
import { menu, type MenuGroup } from '../menu'
import { useAuth } from '../auth'
import { initials, orgLogoSrc } from '../format'
import { ThemeToggle } from './ThemeToggle'

const spring = { type: 'spring', stiffness: 500, damping: 38 } as const

// Grupo/item ativo pelo prefixo mais longo da URL (ex.: /usuarios/perfis vence /usuarios).
function useActive(groups: MenuGroup[]) {
  const { pathname } = useLocation()
  let best: { group: string; href: string } | null = null
  for (const g of groups) {
    for (const it of g.items) {
      if ((pathname === it.href || pathname.startsWith(it.href + '/')) && (!best || it.href.length > best.href.length)) {
        best = { group: g.id, href: it.href }
      }
    }
  }
  return best
}

function GroupButton({ group, open, active, onToggle }: { group: MenuGroup; open: boolean; active: boolean; onToggle: () => void }) {
  const Icon = group.icon
  return (
    <button
      className="nav-btn"
      aria-label={group.label}
      aria-expanded={open}
      aria-current={active ? 'page' : undefined}
      data-open={open}
      onClick={onToggle}
    >
      {active && <motion.span layoutId="nav-active" className="nav-btn__pill" transition={spring} />}
      <motion.span whileTap={{ scale: 0.85 }} className="nav-btn__icon">
        <Icon size={20} strokeWidth={2} />
      </motion.span>
    </button>
  )
}

export function Sidebar() {
  const { user, can, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const visible = menu
    .map((g) => ({ ...g, items: g.items.filter((it) => can(it.perm)) }))
    .filter((g) => g.items.length > 0)
  const active = useActive(visible)
  const group = visible.find((g) => g.id === open)
  const org = user?.organization
  const logo = org?.has_logo ? orgLogoSrc(org.logo_url) : null

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // Grupo com um item só (Visão geral) navega direto, sem abrir o painel.
  const toggle = (g: MenuGroup) => {
    if (g.items.length === 1) {
      setOpen(null)
      navigate(g.items[0].href)
      return
    }
    setOpen((cur) => (cur === g.id ? null : g.id))
  }
  const main = visible.filter((g) => g.id !== 'sistema')
  const system = visible.find((g) => g.id === 'sistema')
  const btn = (g: MenuGroup) => <GroupButton group={g} open={open === g.id} active={active?.group === g.id} onToggle={() => toggle(g)} />

  return (
    <div className="sidebar-wrap" ref={ref}>
      <motion.aside
        className="sidebar"
        initial={{ opacity: 0, x: -24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <Link to="/dashboard" className="sidebar__logo" title={org ? `SUMAD · ${org.trade_name || org.name}` : 'SUMAD'}>
          {logo ? <img src={logo} alt={org?.trade_name || 'Logo'} /> : 'S'}
        </Link>
        <nav className="sidebar__nav" aria-label="Menu principal">
          {main.map((g) => <span key={g.id} style={{ display: 'contents' }}>{btn(g)}</span>)}
          {system && <span className="sidebar__mobile-only">{btn(system)}</span>}
          <span className="sidebar__mobile-only"><ThemeToggle /></span>
        </nav>
        <div className="sidebar__bottom">
          <ThemeToggle />
          {system && btn(system)}
          <div className="avatar" style={{ marginTop: 8 }} title={user ? `${user.name} · ${user.role_display}` : undefined}>
            {initials(user?.name || user?.email || '')}
          </div>
        </div>
      </motion.aside>

      <AnimatePresence>
        {group && (
          <motion.div
            key="flyout"
            className="flyout"
            initial={{ opacity: 0, x: -12, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={group.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <p className="flyout__eyebrow">{group.label}</p>
                <ul className="flyout__list">
                  {group.items.map((it, i) => (
                    <motion.li
                      key={it.href}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.03 * i, duration: 0.2 }}
                    >
                      <Link
                        to={it.href}
                        aria-current={it.href === active?.href ? 'page' : undefined}
                        onClick={() => setOpen(null)}
                      >
                        {it.label}
                        <ArrowUpRight size={15} />
                      </Link>
                    </motion.li>
                  ))}
                </ul>
                {group.id === 'sistema' && (
                  <button className="flyout__logout" onClick={() => { setOpen(null); logout() }}>
                    <LogOut size={15} /> Sair
                  </button>
                )}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
