import type { HTMLAttributes } from 'react';
import { cx } from '@/lib/cx';

type CardProps = HTMLAttributes<HTMLDivElement> & { interactive?: boolean };

export function Card({ interactive = false, className, ...rest }: CardProps) {
  return <div className={cx('card', interactive && 'card-interactive', className)} {...rest} />;
}
