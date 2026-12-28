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
         grid
                ${
                  actions
                    ? 'grid-cols-[auto_minmax(0,1fr)_auto]'
                    : 'grid-cols-[40px_minmax(0,1fr)_40px]'
                }
        items-center gap-2
        w-full lg:max-w-6xl xl:max-w-7xl
        mx-auto
        p-4
        lg:py-5
        sm:px-6 lg:px-8 xl:px-12
        ${className || ''}
      `}
    >
      <BackButton className="justify-self-start" />

      <h1
        className="
          min-w-0
          ${actions ? 'text-left' : 'text-center'}
          text-h2m lg:text-[22px]
          text-text-black
          whitespace-normal
          break-words
        "
      >
        {title}
      </h1>

      <div className="flex items-center justify-end gap-2">
        {actions ?? icon}
      </div>
    </header>
  );
};

export default HeaderTitle;
