import { useEffect, useRef } from 'react'
import { animate, useInView } from 'motion/react'

type Props = { value: number; format: (v: number) => string; duration?: number }

// Anima do último valor exibido até o novo — ao trocar o período o número "rola" em vez de recomeçar do zero.
export function Counter({ value, format, duration = 1.1 }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const shown = useRef(0)
  const inView = useInView(ref, { once: true })

  useEffect(() => {
    if (!inView) return
    const controls = animate(shown.current, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        shown.current = v
        if (ref.current) ref.current.textContent = format(v)
      },
    })
    return () => controls.stop()
  }, [inView, value, format, duration])

  return <span ref={ref}>{format(0)}</span>
}
