export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col">
      <div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-[#F5F7FA]" />
      <div className="mt-4 h-3 w-20 animate-pulse rounded bg-[#F5F7FA]" />
      <div className="mt-2 h-4 w-full animate-pulse rounded bg-[#F5F7FA]" />
      <div className="mt-1.5 h-4 w-2/3 animate-pulse rounded bg-[#F5F7FA]" />
      <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4">
        <div className="h-6 w-20 animate-pulse rounded bg-[#F5F7FA]" />
        <div className="h-4 w-16 animate-pulse rounded bg-[#F5F7FA]" />
      </div>
      <div className="mt-4 h-10 w-full animate-pulse rounded-md bg-[#F5F7FA]" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <div className="aspect-square w-full animate-pulse rounded-lg bg-[#F5F7FA]" />
      </div>
      <div className="space-y-5 lg:col-span-6">
        <div className="h-4 w-32 animate-pulse rounded bg-[#F5F7FA]" />
        <div className="h-10 w-full animate-pulse rounded bg-[#F5F7FA]" />
        <div className="h-10 w-3/4 animate-pulse rounded bg-[#F5F7FA]" />
        <div className="h-8 w-28 animate-pulse rounded bg-[#F5F7FA]" />
        <div className="h-28 w-full animate-pulse rounded bg-[#F5F7FA]" />
        <div className="h-12 w-full animate-pulse rounded-md bg-[#F5F7FA]" />
      </div>
    </div>
  );
}
