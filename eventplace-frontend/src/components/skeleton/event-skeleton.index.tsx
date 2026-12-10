import { Skeleton } from '../ui/skeleton'

// Mesmo contêiner, banner e colunas da página do evento, para a troca do
// skeleton pelo conteúdo não fazer a página pular.
export function EventSkeleton() {
  return (
    <div className="min-h-screen bg-zinc-950" aria-busy="true" aria-label="Carregando evento">
      <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-20 sm:px-6 lg:px-8">
        <Skeleton className="aspect-[16/9] w-full rounded-2xl sm:aspect-[21/9] lg:max-h-96" />

        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
          <div className="flex flex-col gap-10">
            <div>
              <div className="flex gap-2">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-12" />
              </div>
              <Skeleton className="mt-4 h-9 w-3/4" />
              <div className="mt-6 grid gap-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <Skeleton className="size-4 rounded" />
                    <Skeleton className="h-4 w-48" />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Skeleton className="mb-4 h-6 w-28" />
              <div className="flex gap-3">
                <Skeleton className="h-14 w-44 rounded-xl" />
                <Skeleton className="h-14 w-44 rounded-xl" />
              </div>
            </div>

            <div>
              <Skeleton className="mb-4 h-6 w-40" />
              <div className="space-y-2.5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5">
            <Skeleton className="h-6 w-36" />
            <div className="mt-5 space-y-2">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
            <Skeleton className="mt-6 h-11 w-full rounded-xl" />
          </div>
        </div>
      </main>
    </div>
  )
}
