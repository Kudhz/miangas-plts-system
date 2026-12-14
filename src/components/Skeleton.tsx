import React from 'react';

export const Skeleton: React.FC<{ className?: string; style?: React.CSSProperties }> = ({
  className = '',
  style,
}) => <div aria-hidden="true" className={`ui-skeleton ${className}`} style={style} />;

export const StatCardSkeleton: React.FC = () => (
  <div className="scada-panel p-5 space-y-3">
    <div className="flex items-center justify-between">
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-10 w-10 rounded-xl" />
    </div>
    <Skeleton className="h-7 w-28" />
    <div className="flex items-center gap-2 pt-1">
      <Skeleton className="h-5 w-16 rounded-full" />
      <Skeleton className="h-3.5 w-24" />
    </div>
  </div>
);

export const DashboardSkeleton: React.FC = () => (
  <div className="space-y-6 fade-enter">
    <div className="scada-panel p-6 lg:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
      <div className="space-y-3 flex-1 max-w-xl">
        <Skeleton className="h-5 w-44 rounded-full" />
        <Skeleton className="h-7 w-3/4" />
        <Skeleton className="h-4 w-full" />
      </div>
      <div className="scada-inset p-4 w-full lg:w-72 space-y-2.5">
        <div className="flex justify-between">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-4 w-10" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
        <Skeleton className="h-3 w-40" />
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
      <StatCardSkeleton />
      <StatCardSkeleton />
      <StatCardSkeleton />
      <StatCardSkeleton />
    </div>

    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      <div className="scada-panel p-5 xl:col-span-8 space-y-4">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
      <div className="scada-panel p-5 xl:col-span-4 space-y-3">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
    </div>
  </div>
);
