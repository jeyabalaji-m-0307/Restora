import React from 'react';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  rounded?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
}

const ROUNDED_MAP = {
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  full: 'rounded-full',
} as const;

export const Skeleton: React.FC<SkeletonProps> = ({
  rounded = 'lg',
  className = '',
  ...props
}) => {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse bg-[#171717]/8 ${ROUNDED_MAP[rounded]} ${className}`}
      {...props}
    />
  );
};

export const RestaurantCardSkeleton: React.FC = () => (
  <div className="bg-white rounded-2xl border border-[#171717]/8 overflow-hidden">
    <Skeleton rounded="sm" className="aspect-[4/3] w-full rounded-none" />
    <div className="p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-12" />
      </div>
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-3.5 w-3/4" />
    </div>
  </div>
);

export const ReviewCardSkeleton: React.FC = () => (
  <div className="bg-white rounded-2xl border border-[#171717]/8 p-5 space-y-3">
    <div className="flex items-center justify-between">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-4 w-16" />
    </div>
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-4/5" />
    <Skeleton className="h-3 w-32" />
  </div>
);
