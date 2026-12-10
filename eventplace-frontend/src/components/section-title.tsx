import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface SectionTitleProps {
  icon?: LucideIcon
  children: ReactNode
  aside?: ReactNode
}

// Título de seção dentro de uma página: mesmo tamanho, peso e alinhamento
// de ícone em todo o app.
export function SectionTitle({ icon: Icon, children, aside }: SectionTitleProps) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
      <h2 className="flex items-center gap-2 text-lg leading-7 font-semibold tracking-tight text-white">
        {Icon && <Icon aria-hidden className="size-5 shrink-0 text-brand-soft" />}
        {children}
      </h2>
      {aside && <div className="text-sm text-white/50">{aside}</div>}
    </div>
  )
}
