import { type ReactNode } from 'react';
import BackButton from './BackButton';

type HeaderProps = {
  title: string;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
  onIconClick?: () => void;
};

const HeaderTitle = ({ title, icon, actions, className }: HeaderProps) => {
   return (
      <header
        className={`
          relative
          w-full lg:max-w-6xl xl:max-w-7xl
          mx-auto
          ${
            actions
              ? 'flex items-center justify-between gap-1.5 px-3 py-4'
              : 'grid grid-cols-[40px_minmax(0,1fr)_40px] items-center gap-2 p-4'
          }
          lg:py-5
          sm:px-6 lg:px-8 xl:px-12
          ${className || ''}
        `}
      >
        {actions ? (
          <>
            <div className="flex flex-1 items-center gap-1 sm:gap-2 min-w-0">
              <BackButton className="shrink-0" />

              <h1
                title={title}
                className="
                  min-w-0
                  truncate
                  text-[14px]
                  min-[375px]:text-base
                  sm:text-h2m
                  lg:text-[22px]
                  text-text-black
                "
              >
                {title}
              </h1>
            </div>

            <div className="flex shrink-0 items-center justify-end">
              {actions}
            </div>
          </>
        ) : (
          <>
            <BackButton className="justify-self-start" />

            <h1 className="min-w-0 text-center text-h2m lg:text-[22px] text-text-black whitespace-normal break-words">
              {title}
            </h1>

            <div className="flex items-center justify-end gap-2">
              {icon}
            </div>
          </>
        )}
      </header>
    );
  };

export default HeaderTitle;
