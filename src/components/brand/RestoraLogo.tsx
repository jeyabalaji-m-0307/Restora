import React from 'react';

interface RestoraLogoProps {
  variant?: 'default' | 'light' | 'icon';
  light?: boolean;
  size?: 'sm' | 'md' | 'lg';
  brandLabel?: string;
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 28, text: 'text-base' },
  md: { icon: 34, text: 'text-lg' },
  lg: { icon: 42, text: 'text-2xl' },
} as const;

export const RestoraLogo: React.FC<RestoraLogoProps> = ({
  variant = 'default',
  light = false,
  size = 'md',
  brandLabel = 'RESTORA',
  showTagline = false,
  className = '',
}) => {
  const { icon, text } = SIZE_MAP[size];
  const isLightText = light || variant === 'light';
  const wordmarkColor = isLightText ? 'text-[#F5F4F2]' : 'text-[#3B281B] dark:text-[#F4F1F8]';

  return (
    <span
      className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}
    >
      <svg
        width={icon}
        height={icon}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-xs"
      >
        <defs>
          <linearGradient id="restoraMochaCrystal" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#856046" />
            <stop offset="55%" stopColor="#6F4E37" />
            <stop offset="100%" stopColor="#4A3323" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="12" fill="url(#restoraMochaCrystal)" />
        <rect
          x="0.75"
          y="0.75"
          width="38.5"
          height="38.5"
          rx="11.25"
          stroke="#E5E4E2"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        {/* Architectural dining cloche dome */}
        <path
          d="M9.5 25.5C9.5 19.701 14.201 15 20 15C25.799 15 30.5 19.701 30.5 25.5"
          stroke="#F5F4F2"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Cloche crown stem */}
        <circle cx="20" cy="11.5" r="2" fill="#E6E0F0" />
        {/* Table horizon line */}
        <path
          d="M7.5 28.5H32.5"
          stroke="#F5F4F2"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Subtle inner crystal reflection */}
        <path
          d="M16 25.5C16 23.2909 17.7909 21.5 20 21.5C22.2091 21.5 24 23.2909 24 25.5"
          stroke="#E6E0F0"
          strokeOpacity="0.75"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>

      {variant !== 'icon' && (
        <span className="flex flex-col">
          <span
            className={`font-extrabold tracking-[0.1em] leading-none ${text} ${wordmarkColor}`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {brandLabel}
          </span>
          {showTagline && (
            <span
              className={`text-[10px] font-semibold tracking-wider mt-1 ${
                isLightText ? 'text-[#E6E0F0]/85' : 'text-[#6F4E37] dark:text-[#E6E0F0]/80'
              }`}
            >
              Discover. Connect. Experience.
            </span>
          )}
        </span>
      )}
    </span>
  );
};
