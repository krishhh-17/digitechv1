export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Loading products"
      role="status"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-lg border border-[#232834] bg-[#12151C] p-3"
        >
          <div className="aspect-[4/3] w-full rounded-md bg-[#1B202C]" />
          <div className="px-2 pb-2 pt-4">
            <div className="flex justify-between">
              <div className="h-3 w-24 rounded bg-[#1B202C]" />
              <div className="h-3 w-14 rounded bg-[#1B202C]" />
            </div>
            <div className="mt-3 h-4 w-full rounded bg-[#1B202C]" />
            <div className="mt-2 h-4 w-2/3 rounded bg-[#1B202C]" />
            <div className="mt-5 flex justify-between">
              <div className="h-5 w-16 rounded bg-[#1B202C]" />
              <div className="h-4 w-12 rounded bg-[#1B202C]" />
            </div>
            <div className="mt-4 flex gap-2 border-t border-[#232834] pt-4">
              <div className="h-10 flex-1 rounded-md bg-[#1B202C]" />
              <div className="h-10 w-10 rounded-md bg-[#1B202C]" />
              <div className="h-10 w-10 rounded-md bg-[#1B202C]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div
      className="grid animate-pulse grid-cols-1 gap-10 lg:grid-cols-12"
      aria-label="Loading product details"
      role="status"
    >
      <div className="lg:col-span-6">
        <div className="aspect-square w-full rounded-lg border border-[#232834] bg-[#141821]" />
      </div>
      <div className="space-y-6 lg:col-span-6">
        <div className="h-4 w-32 rounded bg-[#1B202C]" />
        <div className="h-9 w-5/6 rounded bg-[#1B202C]" />
        <div className="h-7 w-28 rounded bg-[#1B202C]" />
        <div className="space-y-2.5 pt-4">
          <div className="h-4 w-full rounded bg-[#1B202C]" />
          <div className="h-4 w-full rounded bg-[#1B202C]" />
          <div className="h-4 w-4/5 rounded bg-[#1B202C]" />
        </div>
        <div className="h-12 w-full rounded-md bg-[#1B202C]" />
      </div>
    </div>
  );
}
