import { cx } from '@/lib/cx';

type SkeletonProps = {
  width?: number | string;
  height?: number | string;
  circle?: boolean;
  className?: string;
};

export function Skeleton({
  width = '100%',
  height = 16,
  circle = false,
  className,
}: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cx('skeleton', circle && 'skeleton-circle', className)}
      style={{ width, height }}
    />
  );
}
