export function TaskSkeletonList({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading tasks">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
        >
          <div className="flex gap-3">
            <div className="mt-1 h-5 w-5 shrink-0 rounded-full bg-gray-200" />
            <div className="flex-1 space-y-3">
              <div className="h-4 w-2/3 rounded bg-gray-200" />
              <div className="flex gap-2">
                <div className="h-5 w-24 rounded-full bg-gray-200" />
                <div className="h-5 w-20 rounded-full bg-gray-200" />
              </div>
              <div className="h-3 w-1/3 rounded bg-gray-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
