import { Suspense } from "react"
import type { ReactNode } from "react"

export default function PageContentBoundary({
  children,
}: {
  children: ReactNode
}) {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className="grid gap-4 p-6 md:grid-cols-2 md:p-10 lg:grid-cols-3"
        >
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-xl border border-border bg-surface"
            />
          ))}
        </div>
      }
    >
      {children}
    </Suspense>
  )
}
