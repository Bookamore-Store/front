export const initFavicon = (): (() => void) => {
  const favicon = document.querySelector<HTMLLinkElement>('#favicon');

  if (!favicon) return () => {};

  const updateFavicon = () => {
    favicon.href = document.hidden
      ? '/favicon-inactive.svg'
      : '/favicon-active.svg';
  };

  document.addEventListener('visibilitychange', updateFavicon);

  updateFavicon();

  return () => {
    document.removeEventListener('visibilitychange', updateFavicon);
  };
};