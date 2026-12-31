export function CreateSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <p className="sr-only">{label}</p>
      <div className="mb-6 md:mb-8">
        <div className="h-9 w-56 animate-skeleton rounded-md bg-line/80 sm:h-10 sm:w-72" />
        <div className="mt-3 h-4 w-full max-w-xl animate-skeleton rounded-md bg-line/60" />
      </div>
      <div className="rounded-lg border border-line/70 bg-paper p-3 sm:p-4">
        <div className="h-36 animate-skeleton rounded-md bg-sand sm:h-40" />
      </div>
      <div className="mt-6">
        <div className="mb-4 flex items-center gap-1.5">
          <div className="size-9 animate-skeleton rounded-full bg-line/80" />
          <div className="size-9 animate-skeleton rounded-full bg-line/70" />
          <div className="size-9 animate-skeleton rounded-full bg-line/70" />
          <div className="size-9 animate-skeleton rounded-full bg-line/70" />
          <div className="h-8 w-16 animate-skeleton rounded-full bg-line/70" />
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex items-stretch gap-3 sm:gap-4">
            <div className="h-20 w-52 animate-skeleton rounded-md bg-paper sm:w-60" />
            <div className="h-20 min-w-0 flex-1 animate-skeleton rounded-md bg-line/50" />
          </div>
          <div className="flex items-stretch gap-3 sm:gap-4">
            <div className="h-20 w-52 animate-skeleton rounded-md bg-paper sm:w-60" />
            <div className="h-20 min-w-0 flex-1 animate-skeleton rounded-md bg-line/50" />
          </div>
        </div>
      </div>
    </div>
  )
}
