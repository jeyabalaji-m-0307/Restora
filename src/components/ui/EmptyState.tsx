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
      className={`rounded-2xl border border-dashed border-[#171717]/15 bg-white/80 text-center flex flex-col items-center justify-center ${
        compact ? 'px-6 py-8' : 'px-8 py-12'
      } ${className}`}
    >
      {icon && (
        <div
          className="h-11 w-11 rounded-xl bg-[#F5F3EF] text-[#171717]/70 flex items-center justify-center mb-3.5"
          aria-hidden="true"
        >
          {icon}
        </div>
      )}
      <h3 className="text-base font-bold text-[#171717] tracking-tight">{title}</h3>
      <p className="text-sm text-[#171717]/65 mt-1.5 max-w-md leading-relaxed">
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
