import React from 'react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  compact?: boolean;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  secondaryAction,
  compact = false,
  className = '',
}) => {
  return (
    <div
      className={`crystal-glass-strong rounded-3xl border border-dashed border-[#6F4E37]/24 dark:border-[#E6E0F0]/22 text-center flex flex-col items-center justify-center ${
        compact ? 'px-6 py-8' : 'px-8 py-12'
      } ${className}`}
    >
      {icon && (
        <div
          className="h-12 w-12 rounded-2xl crystal-platinum-surface text-[#6F4E37] dark:text-[#E6E0F0] flex items-center justify-center mb-3.5"
          aria-hidden="true"
        >
          {icon}
        </div>
      )}
      <h3 className="text-base font-bold text-[#2C1E15] dark:text-[#F4F1F8] tracking-tight">{title}</h3>
      <p className="text-sm text-[var(--role-text-muted)] mt-1.5 max-w-md leading-relaxed">
        {description}
      </p>
      {(action || secondaryAction) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
};
