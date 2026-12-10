import { Skeleton } from "@/components/ui/skeleton";

// Uma linha da lista "Quem entrou".
export function EventCheckinSkeleton() {
  return (
    <li className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:gap-6" aria-hidden>
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-44" />
        <Skeleton className="h-3.5 w-60" />
      </div>
      <div className="flex gap-6">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-28" />
      </div>
    </li>
  );
}
