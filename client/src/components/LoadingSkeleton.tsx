export function PostCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[4/3] w-full rounded-[24px] bg-[#E8E2D7]" />
      <div className="mt-4 flex flex-col items-center gap-2 px-4">
        <div className="h-3 w-28 rounded-full bg-[#E8E2D7]" />
        <div className="h-5 w-4/5 rounded-full bg-[#E8E2D7]" />
        <div className="h-5 w-3/5 rounded-full bg-[#E8E2D7]" />
      </div>
    </div>
  );
}

export function ArticleDetailSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-80 w-full bg-[#E8E2D7] sm:h-[420px]" />
      <div className="mx-auto max-w-2xl px-6 py-12">
        <div className="mx-auto h-10 w-4/5 rounded-lg bg-[#E8E2D7]" />
        <div className="mx-auto mt-4 h-4 w-56 rounded-full bg-[#E8E2D7]" />
        <div className="mt-10 space-y-4">
          <div className="h-4 w-full rounded bg-[#E8E2D7]" />
          <div className="h-4 w-11/12 rounded bg-[#E8E2D7]" />
          <div className="h-4 w-10/12 rounded bg-[#E8E2D7]" />
          <div className="h-4 w-full rounded bg-[#E8E2D7]" />
        </div>
      </div>
    </div>
  );
}
