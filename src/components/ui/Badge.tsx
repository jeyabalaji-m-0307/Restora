import React from 'react';

export type BadgeVariant = 'neutral' | 'coral' | 'forest' | 'warning' | 'danger';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[#F5F3EF] text-[#171717]/80 border-[#171717]/10',
  coral: 'bg-[#FEF2F0] text-[#C83D2A] border-[#F05A45]/20',
  forest: 'bg-[#ECF5F2] text-[#216650] border-[#287A61]/20',
  warning: 'bg-[#FEF7EC] text-[#B45309] border-[#D97706]/20',
  danger: 'bg-[#FEF2F2] text-[#B91C1C] border-[#DC2626]/20',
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
