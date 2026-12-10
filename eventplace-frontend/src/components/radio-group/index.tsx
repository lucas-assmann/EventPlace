import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '../ui/radio-group'


export interface RadioOption {
  id: string
  label: string
  description?: string
  badge?: string
}

interface RadioGroupFieldProps {
  options: RadioOption[]
  value: string
  onValueChange: (value: string) => void
}

export function RadioGroupField({ options, value, onValueChange }: RadioGroupFieldProps) {
  return (
    <RadioGroup value={value} onValueChange={onValueChange} className="flex flex-col gap-2">
      {options.map((option) => (
        <Label
          key={option.id}
          htmlFor={option.id}
          className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3.5 transition-colors ${value === option.id
              ? 'border-brand/60 bg-brand/10'
              : 'border-line bg-zinc-950/60 hover:border-white/15'
            }`}
        >
          <div className="flex items-center gap-3">
            <RadioGroupItem id={option.id} value={option.id} className="border-white/30" />
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-white">{option.label}</span>
              {option.description && (
                <span className="text-xs text-white/50">{option.description}</span>
              )}
            </div>
          </div>
          {option.badge && (
            <span className={`shrink-0 whitespace-nowrap text-sm font-semibold tabular-nums ${value === option.id ? 'text-brand-soft' : 'text-white/70'}`}>
              {option.badge}
            </span>
          )}
        </Label>
      ))}
    </RadioGroup>
  )
}