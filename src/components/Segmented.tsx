import { motion } from 'motion/react'

type Props<T extends string> = {
  id: string
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}

export function Segmented<T extends string>({ id, options, value, onChange }: Props<T>) {
  return (
    <div className="segmented" role="group">
      {options.map((o) => (
        <button key={o.value} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.value === value && (
            <motion.span layoutId={`seg-${id}`} className="segmented__pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
          )}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  )
}
