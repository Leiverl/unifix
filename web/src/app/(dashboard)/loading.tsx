import { CardSkeleton } from '@/components/ui/skeleton'

export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="h-3 w-32 bg-stone-200 rounded mb-4" />
        <div className="h-8 w-96 bg-stone-200 rounded mb-2" />
        <div className="h-4 w-64 bg-stone-200 rounded" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <div className="h-5 w-40 bg-stone-200 rounded" />
        <div className="h-3 w-56 bg-stone-200 rounded" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-border py-3 last:border-0">
            <div className="h-4 w-4 bg-stone-200 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-3/4 bg-stone-200 rounded" />
              <div className="h-3 w-1/2 bg-stone-200 rounded" />
            </div>
            <div className="h-5 w-16 bg-stone-200 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  )
}
