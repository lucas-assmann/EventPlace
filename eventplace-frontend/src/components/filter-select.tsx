import { ChevronDown } from 'lucide-react'
import { useId } from 'react'

interface Option {
  value: string
  label: string
}

interface FilterSelectProps {
  label: string
  value: string
  options: Option[]
  onChange: (value: string) => void
}

// Seletor das barras de filtro (eventos e ingressos), com rótulo visível.
export function FilterSelect({ label, value, options, onChange }: FilterSelectProps) {
  const id = useId()
  return (
    <div className="flex min-w-36 flex-1 flex-col gap-1.5 sm:flex-none">
      <label htmlFor={id} className="text-xs font-medium text-white/55">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 w-full appearance-none rounded-lg border border-line bg-surface-2 pr-9 pl-3 text-sm text-white outline-none transition-colors hover:border-white/15 focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/30"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value} className="bg-zinc-900">
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-white/45" />
      </div>
    </div>
  )
}
