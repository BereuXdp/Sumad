import type { ReactNode } from 'react'
import { motion, type Variants } from 'motion/react'

export const ease = [0.16, 1, 0.3, 1] as const

export const gridVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } },
}

export const cardVariants: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease } },
}

type Props = {
  className?: string
  title?: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
}

export function Card({ className = '', title, subtitle, action, children }: Props) {
  return (
    <motion.section className={`card ${className}`} variants={cardVariants} whileHover={{ y: -3 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}>
      {(title || action) && (
        <header className="card__head">
          <div>
            {title && <h2 className="card__title">{title}</h2>}
            {subtitle && <p className="card__sub">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </motion.section>
  )
}
