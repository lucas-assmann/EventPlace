import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface MetaItemProps {
  icon: LucideIcon
  children: ReactNode
  className?: string
}

// Ícone + texto de informação (data, local, organizador). O ícone fica
// alinhado à primeira linha, mesmo quando o texto quebra em duas.
export function MetaItem({ icon: Icon, children, className = '' }: MetaItemProps) {
  return (
    <div className={`flex items-start gap-2.5 text-sm leading-5 text-white/70 ${className}`}>
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-soft" />
      <span className="min-w-0">{children}</span>
    </div>
  )
}
