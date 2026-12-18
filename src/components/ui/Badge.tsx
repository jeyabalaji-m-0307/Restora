import React from 'react';

export type BadgeVariant = 'neutral' | 'coral' | 'forest' | 'warning' | 'danger';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral:
    'bg-[#F5F3EF] dark:bg-white/10 text-[#2C1E15]/85 dark:text-[#E6E0F0] border-[#6F4E37]/15 dark:border-white/15',
  coral:
    'bg-[#FEF2F0] dark:bg-rose-500/15 text-[#9E3A33] dark:text-rose-200 border-[#9E3A33]/20 dark:border-rose-400/25',
  forest:
    'bg-[#ECF5F2] dark:bg-emerald-500/15 text-[#216650] dark:text-emerald-200 border-[#287A61]/25 dark:border-emerald-400/25',
  warning:
    'bg-[#FEF7EC] dark:bg-amber-500/15 text-[#92400E] dark:text-amber-200 border-[#D97706]/25 dark:border-amber-400/25',
  danger:
    'bg-[#FEF2F2] dark:bg-red-500/15 text-[#B91C1C] dark:text-red-200 border-[#DC2626]/25 dark:border-red-400/25',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  icon,
  className = '',
  children,
  ...props
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded-md border whitespace-nowrap shrink-0 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {icon && <span className="shrink-0 inline-flex">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
