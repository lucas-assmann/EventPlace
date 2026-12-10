import { Skeleton } from '@/components/ui/skeleton'

// Mesmo formato do TicketCard: canhoto com a data e o corpo.
export function TicketCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface sm:flex-row" aria-hidden>
      <div className="flex items-center gap-3 border-b border-dashed border-white/12 px-5 py-3 sm:w-28 sm:flex-col sm:justify-center sm:border-r sm:border-b-0 sm:py-5">
        <Skeleton className="h-8 w-10" />
        <Skeleton className="h-4 w-14" />
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-5 w-56" />
          <Skeleton className="h-4 w-40" />
        </div>
        <div className="space-y-2 sm:flex sm:flex-col sm:items-end">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-6 w-36" />
        </div>
      </div>
    </div>
  )
}
