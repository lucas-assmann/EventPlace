import { Badge } from '@/components/ui/badge'

type EventStatus = 'WILL_HAPPEN' | 'ONGOING' | 'FINISHED'

const statusInfo: Record<EventStatus, { label: string; variant: 'willHappen' | 'ongoing' | 'finished' }> = {
  WILL_HAPPEN: { label: 'Em breve', variant: 'willHappen' },
  ONGOING: { label: 'Em andamento', variant: 'ongoing' },
  FINISHED: { label: 'Encerrado', variant: 'finished' },
}

export function StatusTag({ status }: { status: EventStatus }) {
  const info = statusInfo[status] ?? statusInfo.WILL_HAPPEN
  return <Badge variant={info.variant}>{info.label}</Badge>
}

export function AgeTag({ age }: { age?: string }) {
  return <Badge variant="age">{age === 'ADULT' ? '18+' : 'Livre'}</Badge>
}

// Status primeiro: é o que muda e o que mais interessa a quem procura.
export function EventTags({ status, age }: { status: EventStatus; age?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatusTag status={status} />
      <AgeTag age={age} />
    </div>
  )
}
