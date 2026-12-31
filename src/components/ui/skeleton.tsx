import { cn } from '~/lib/utils';

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('bg-secondary rounded-md motion-safe:animate-pulse', className)}
      {...props}
    />
  );
}

const BalanceSkeleton: React.FC = () => {
  return (
    <div className="flex w-full gap-4">
      <Skeleton className="h-10 w-10 rounded-full" />
      <div className="flex-1">
        <Skeleton className="h-10" />
      </div>
    </div>
  );
};

/** Holds the shape of a card list, so the content lands where the eye already is. */
const ListSkeleton: React.FC<{ rows?: number; hero?: boolean }> = ({ rows = 6, hero = false }) => (
  <div className="flex flex-col gap-4" aria-hidden>
    {hero && <Skeleton className="bg-card h-36 rounded-2xl" />}
    <div className="bg-card rounded-2xl">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="row-sep flex h-[4.25rem] items-center gap-3 px-4">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <Skeleton className="h-4 w-32" />
          <Skeleton className="ml-auto h-4 w-14" />
        </div>
      ))}
    </div>
  </div>
);

export { Skeleton, BalanceSkeleton, ListSkeleton };
