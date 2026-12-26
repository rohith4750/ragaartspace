import Skeleton from '@mui/material/Skeleton';

/** Grey shapes in the places of the pieces, while the shop loads. */
export default function ShopLoading() {
  return (
    <div aria-busy="true" className="flex-1">
      <section className="bg-floor text-rice">
        <div className="wrap h-52 pt-5 lg:h-56 lg:pt-9">
          <Skeleton variant="text" width={160} height={56} sx={{ bgcolor: 'rgb(255 246 230 / 0.2)' }} />
          <Skeleton variant="text" width={260} sx={{ bgcolor: 'rgb(255 246 230 / 0.2)' }} />
        </div>
      </section>
      <div className="wrap grid grid-cols-2 gap-x-3 gap-y-6 py-6 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4 lg:gap-x-6">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <Skeleton variant="rounded" height="auto" sx={{ aspectRatio: '4 / 5', borderRadius: 6 }} />
            <Skeleton variant="text" sx={{ mt: 1, fontSize: '1.2rem' }} />
            <Skeleton variant="text" width="50%" />
          </div>
        ))}
      </div>
    </div>
  );
}
