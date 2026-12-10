import { Skeleton } from '@/components/ui/skeleton'

// Mesmas proporções do EventCard.
export function EventCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface" aria-hidden>
      <Skeleton className="aspect-[16/9] w-full rounded-none" />
      <div className="p-4">
        <div className="flex gap-2">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-6 w-12" />
        </div>
        <Skeleton className="mt-3 h-6 w-4/5" />
        <Skeleton className="mt-3 h-4 w-3/5" />
        <Skeleton className="mt-2 h-4 w-1/2" />
        <div className="mt-5 flex items-end justify-between border-t border-line pt-3.5">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-5 w-20" />
          </div>
          <div className="flex flex-col items-end space-y-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-12" />
          </div>
        </div>
      </div>
    </div>
  )
}
