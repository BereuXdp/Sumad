import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { ChevronRight } from 'lucide-react'
import { ease } from './Card'

export function PageHeader({ group, title, description, actions }: {
  group: string
  title: string
  description: string
  actions?: ReactNode
}) {
  return (
    <motion.header
      className="topbar page-head"
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease }}
    >
      <div>
        <p className="eyebrow crumbs">{group} <ChevronRight size={12} /> {title}</p>
        <h1><strong>{title}</strong></h1>
        <p className="topbar__sub">{description}</p>
      </div>
      {actions && <div className="topbar__actions page-head__actions">{actions}</div>}
    </motion.header>
  )
}
