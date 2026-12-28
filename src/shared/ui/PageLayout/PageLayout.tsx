import { type ReactNode } from 'react';
import { BottomNav } from '@shared/ui/BottomNav';
import HeaderTitle from '@/shared/ui/HeaderTitle';

export const PageLayout = ({
  title,
  children,
  headerActions,
  className = '',
}: {
  title: string;
  children: React.ReactNode;
  headerActions?: ReactNode;
  className?: string;
}) => (
  <div className="min-h-screen">
    <HeaderTitle
    title={title}
    actions={headerActions}
    />

    <main
      className={`mx-auto w-full lg:max-w-6xl xl:max-w-7xl px-3.5 sm:px-6 lg:px-8 xl:px-12 ${className}`}
    >
      {children}
      <div className="h-[65px]" />
    </main>

    <BottomNav />
  </div>
);
