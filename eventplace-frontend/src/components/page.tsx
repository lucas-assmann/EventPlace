import type { ReactNode } from 'react'

// Contêiner único das páginas: mesma largura e mesmas margens laterais em
// todo o app (antes cada página escolhia as suas).
export function Page({ children, narrow = false, className = '' }: { children: ReactNode; narrow?: boolean; className?: string }) {
  return (
    <main className={`mx-auto w-full ${narrow ? 'max-w-3xl' : 'max-w-6xl'} px-4 pt-10 pb-20 sm:px-6 lg:px-8 ${className}`}>
      {children}
    </main>
  )
}

interface PageHeaderProps {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance text-white sm:text-4xl">{title}</h1>
        {description && <p className="mt-2 max-w-prose text-base leading-7 text-white/60">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

// Grade dos cards de evento (página inicial, busca, locais, meus eventos).
export const cardGrid = 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-white/12 px-6 py-14 text-center">
      <p className="text-base font-semibold text-white">{title}</p>
      {description && <p className="mt-1 max-w-md text-sm leading-6 text-white/55">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
