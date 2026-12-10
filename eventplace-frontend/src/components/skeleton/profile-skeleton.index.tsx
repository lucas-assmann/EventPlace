import { Page } from '@/components/page'
import { Skeleton } from '@/components/ui/skeleton'

// Mesmo desenho da página de perfil.
export function ProfileSkeleton() {
  return (
    <div className="min-h-screen bg-zinc-950" aria-busy="true">
      <Page narrow>
        <div className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <Skeleton className="size-24 rounded-full" />
            <div className="flex flex-col items-center gap-2 sm:items-start">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-64" />
              <div className="mt-1 flex gap-2">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-32" />
              </div>
            </div>
          </div>
          <Skeleton className="h-11 w-36 self-center rounded-xl" />
        </div>
        <div className="mt-5 grid grid-cols-3 gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-line bg-surface px-5 py-4">
              <Skeleton className="h-8 w-10" />
              <Skeleton className="mt-2 h-4 w-28" />
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-2xl border border-line bg-surface p-6">
          <Skeleton className="h-6 w-36" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex gap-6 border-b border-line py-3.5 last:border-0">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-48" />
            </div>
          ))}
        </div>
      </Page>
    </div>
  )
}
