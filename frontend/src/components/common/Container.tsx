import { type PropsWithChildren } from 'react';

interface ContainerProps extends PropsWithChildren {
  className?: string;
}

export default function Container({ children, className }: Readonly<ContainerProps>) {
  return (
    <div className={` max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${className ?? ''}`}>{children}</div>
  );
}
