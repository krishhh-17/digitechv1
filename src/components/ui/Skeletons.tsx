export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col rounded-xl border border-[#DCE2EA] bg-white p-4">
      <div className="aspect-[4/3] w-full animate-pulse rounded-lg bg-[#EAEEF3]" />
      <div className="mt-4 flex items-center justify-between">
        <div className="h-3 w-20 animate-pulse rounded bg-[#EAEEF3]" />
        <div className="h-3 w-14 animate-pulse rounded bg-[#EAEEF3]" />
      </div>
      <div className="mt-3 h-4 w-full animate-pulse rounded bg-[#EAEEF3]" />
      <div className="mt-2 h-4 w-2/3 animate-pulse rounded bg-[#EAEEF3]" />
      <div className="mt-5 flex items-center justify-between border-t border-[#EAEEF3] pt-4">
        <div className="h-6 w-20 animate-pulse rounded bg-[#EAEEF3]" />
        <div className="h-4 w-16 animate-pulse rounded bg-[#EAEEF3]" />
      </div>
      <div className="mt-4 h-10 w-full animate-pulse rounded-md bg-[#EAEEF3]" />
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <div className="aspect-square w-full animate-pulse rounded-xl border border-[#DCE2EA] bg-[#EAEEF3]" />
      </div>
      <div className="space-y-5 lg:col-span-6">
        <div className="h-4 w-32 animate-pulse rounded bg-[#EAEEF3]" />
        <div className="h-10 w-full animate-pulse rounded bg-[#EAEEF3]" />
        <div className="h-10 w-3/4 animate-pulse rounded bg-[#EAEEF3]" />
        <div className="h-8 w-28 animate-pulse rounded bg-[#EAEEF3]" />
        <div className="h-28 w-full animate-pulse rounded bg-[#EAEEF3]" />
        <div className="h-12 w-full animate-pulse rounded-md bg-[#EAEEF3]" />
      </div>
    </div>
  );
}
