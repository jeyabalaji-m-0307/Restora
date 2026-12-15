import React from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'forest' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

export interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    'crystal-mocha-surface text-[#F7F6F4] hover:brightness-110 active:scale-[0.985] border border-white/20',
  secondary:
    'crystal-glass-strong text-[#3B281B] dark:text-[#F4F1F8] hover:brightness-[1.03] active:scale-[0.985]',
  accent:
    'bg-[#583D2A] text-[#F7F6F4] hover:bg-[#473020] active:scale-[0.985] shadow-sm',
  forest:
    'bg-[#6F4E37] text-[#F7F6F4] hover:bg-[#583D2A] active:scale-[0.985] shadow-sm',
  outline:
    'bg-white/65 dark:bg-white/6 backdrop-blur-md text-[#3B281B] dark:text-[#F4F1F8] border border-[#6F4E37]/25 dark:border-[#E5E4E2]/22 hover:bg-[#E6E0F0]/55 dark:hover:bg-white/12',
  ghost:
    'bg-transparent text-[#3B281B] dark:text-[#F4F1F8] hover:bg-[#6F4E37]/10 dark:hover:bg-white/10',
  danger:
    'bg-[#8F352E] text-white hover:bg-[#772B25] active:scale-[0.985] shadow-xs',
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-xs font-semibold gap-1.5 rounded-xl',
  md: 'h-11 px-5 text-sm font-semibold gap-2 rounded-2xl',
  lg: 'h-12 px-6 text-sm font-semibold gap-2 rounded-2xl',
};

export function getButtonClasses(
  variant: ButtonVariant = 'primary',
  size: ButtonSize = 'md',
  fullWidth = false,
  className = ''
): string {
  return `inline-flex items-center justify-center whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]/45 focus-visible:ring-offset-2 disabled:opacity-55 disabled:cursor-not-allowed ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${fullWidth ? 'w-full' : ''} ${className}`;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      disabled,
      className = '',
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || isLoading}
        className={getButtonClasses(variant, size, fullWidth, className)}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0 inline-flex">{leftIcon}</span>
        )}
        <span className="inline-flex items-center gap-1.5">{children}</span>
        {!isLoading && rightIcon && (
          <span className="shrink-0 inline-flex">{rightIcon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export const ButtonLink: React.FC<ButtonLinkProps> = ({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  fullWidth = false,
  className = '',
  children,
  ...props
}) => {
  return (
    <Link className={getButtonClasses(variant, size, fullWidth, className)} {...props}>
      {leftIcon && <span className="shrink-0 inline-flex">{leftIcon}</span>}
      <span className="inline-flex items-center gap-1.5">{children}</span>
      {rightIcon && <span className="shrink-0 inline-flex">{rightIcon}</span>}
    </Link>
  );
};
