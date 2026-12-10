import { Page } from '@/components/page'
import { Skeleton } from '@/components/ui/skeleton'

function FieldSkeleton({ label = 'w-20' }: { label?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Skeleton className={`h-4 ${label}`} />
      <Skeleton className="h-10 w-full rounded-lg" />
    </div>
  )
}

// Formulário em carregamento (editar perfil e editar evento): mesmo
// contêiner, cabeçalho e seções do formulário real.
export function EditProfileSkeleton() {
  return (
    <div className="min-h-screen bg-zinc-950" aria-busy="true">
      <Page narrow>
        <div className="mb-8">
          <Skeleton className="h-9 w-56" />
          <Skeleton className="mt-3 h-5 w-72" />
        </div>
        <div className="flex flex-col gap-6">
          {[3, 2].map((rows, section) => (
            <div key={section} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
              <Skeleton className="h-6 w-40" />
              <div className="grid grid-cols-2 gap-4">
                <FieldSkeleton />
                <FieldSkeleton label="w-24" />
              </div>
              {Array.from({ length: rows - 1 }).map((_, i) => (
                <FieldSkeleton key={i} label="w-28" />
              ))}
            </div>
          ))}
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </Page>
    </div>
  )
}
