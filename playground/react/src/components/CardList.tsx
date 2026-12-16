import type { ReactNode } from 'react';

export default function CardList({
  columns = 3,
  gap = '16px',
  children,
  ...rest
}: {
  columns?: number | string;
  gap?: string;
  children?: ReactNode;
} & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className="card-list"
      style={{ '--columns': columns, gap } as React.CSSProperties}
      {...rest}
    >
      {children}
    </div>
  );
}
