import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const dim = size === 'sm' ? 28 : size === 'lg' ? 42 : 34;
  const textClass =
    size === 'sm'
      ? 'text-base font-bold'
      : size === 'lg'
      ? 'text-2xl font-extrabold'
      : 'text-lg font-bold';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="11" fill="#4F46E5" />
        {/* Open education book base */}
        <path
          d="M9.5 26.5C12.5 24.8 16.4 24.8 20 26.8C23.6 24.8 27.5 24.8 30.5 26.5V29.8C27.4 28.2 23.6 28.2 20 30.2C16.4 28.2 12.6 28.2 9.5 29.8V26.5Z"
          fill="#FFFFFF"
        />
        {/* Acoustic soundwave bars rising from the open book */}
        <rect x="18.4" y="10.5" width="3.2" height="12.2" rx="1.6" fill="#FFFFFF" />
        <rect x="13" y="14" width="3" height="7.8" rx="1.5" fill="#C7D2FE" />
        <rect x="24" y="14" width="3" height="7.8" rx="1.5" fill="#C7D2FE" />
        <rect x="8.8" y="16.5" width="2.4" height="4.8" rx="1.2" fill="#93C5FD" />
        <rect x="28.8" y="16.5" width="2.4" height="4.8" rx="1.2" fill="#93C5FD" />
      </svg>
      {showWordmark && (
        <span className={`font-display tracking-tight text-slate-900 dark:text-white ${textClass}`}>
          Speak<span className="text-indigo-600 dark:text-indigo-400">2</span>Learn
        </span>
      )}
    </span>
  );
};
