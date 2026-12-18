import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDown, Loader2, Search, X } from 'lucide-react';
import { AnimatedCounter } from '../motion/MotionPrimitives';
import { useCursorGlassReflection } from '../../lib/crystalMotion';

export interface LiquidGlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  magnetic?: boolean;
}

const BTN_SIZES = {
  sm: 'h-9 px-4 text-xs rounded-xl gap-1.5',
  md: 'h-11 px-5 text-sm rounded-2xl gap-2',
  lg: 'h-12 px-6 text-sm rounded-2xl gap-2',
};

export const LiquidGlassButton: React.FC<LiquidGlassButtonProps> = ({
  children,
  className = '',
  isLoading,
  leftIcon,
  rightIcon,
  size = 'md',
  magnetic = false,
  disabled,
  type = 'button',
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  ...rest
}) => {
  const { surfaceRef, handlePointerEnter, handlePointerMove, handlePointerLeave } =
    useCursorGlassReflection<HTMLButtonElement>({
      disabled: Boolean(disabled || isLoading),
      glowOpacity: 0.9,
      magnetic,
      maxMagneticPx: 2,
    });

  return (
    <button
      ref={surfaceRef}
      type={type}
      disabled={disabled || isLoading}
      onPointerEnter={(e) => {
        handlePointerEnter(e.clientX, e.clientY);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        handlePointerMove(e.clientX, e.clientY);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        handlePointerLeave();
        onPointerLeave?.(e);
      }}
      className={`crystal-glass crystal-sheen crystal-specular-surface btn-shine inline-flex items-center justify-center font-semibold text-[#3B281B] dark:text-[#F4F1F8] whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.01] hover:border-white/95 dark:hover:border-[#E6E0F0]/35 active:scale-[0.975] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]/50 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer ${BTN_SIZES[size]} ${className}`}
      {...rest}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : leftIcon}
      <span className="inline-flex items-center gap-1.5">{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
};

export const CrystalPrimaryButton: React.FC<LiquidGlassButtonProps> = ({
  children,
  className = '',
  isLoading,
  leftIcon,
  rightIcon,
  size = 'md',
  magnetic = true,
  disabled,
  type = 'button',
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  ...rest
}) => {
  const { surfaceRef, handlePointerEnter, handlePointerMove, handlePointerLeave } =
    useCursorGlassReflection<HTMLButtonElement>({
      disabled: Boolean(disabled || isLoading),
      glowOpacity: 0.72,
      magnetic,
      maxMagneticPx: 2,
    });

  return (
    <button
      ref={surfaceRef}
      type={type}
      disabled={disabled || isLoading}
      onPointerEnter={(e) => {
        handlePointerEnter(e.clientX, e.clientY);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        handlePointerMove(e.clientX, e.clientY);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        handlePointerLeave();
        onPointerLeave?.(e);
      }}
      className={`crystal-mocha-surface crystal-specular-surface btn-shine inline-flex items-center justify-center font-semibold text-[#F7F6F4] border border-white/25 whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.975] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]/60 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer ${BTN_SIZES[size]} ${className}`}
      {...rest}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : leftIcon}
      <span className="inline-flex items-center gap-1.5">{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
};

export const CrystalSecondaryButton: React.FC<LiquidGlassButtonProps> = ({
  children,
  className = '',
  isLoading,
  leftIcon,
  rightIcon,
  size = 'md',
  disabled,
  type = 'button',
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  ...rest
}) => {
  const { surfaceRef, handlePointerEnter, handlePointerMove, handlePointerLeave } =
    useCursorGlassReflection<HTMLButtonElement>({
      disabled: Boolean(disabled || isLoading),
      glowOpacity: 0.85,
    });

  return (
    <button
      ref={surfaceRef}
      type={type}
      disabled={disabled || isLoading}
      onPointerEnter={(e) => {
        handlePointerEnter(e.clientX, e.clientY);
        onPointerEnter?.(e);
      }}
      onPointerMove={(e) => {
        handlePointerMove(e.clientX, e.clientY);
        onPointerMove?.(e);
      }}
      onPointerLeave={(e) => {
        handlePointerLeave();
        onPointerLeave?.(e);
      }}
      className={`crystal-specular-surface bg-gradient-to-br from-[#EFEAF6]/85 via-[#E6E0F0]/80 to-[#E5E4E2]/70 dark:from-[#332A3C]/85 dark:to-[#282130]/85 backdrop-blur-md text-[#4A3323] dark:text-[#F4F1F8] border border-[#6F4E37]/20 dark:border-[#E5E4E2]/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] inline-flex items-center justify-center font-semibold whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 hover:from-[#F2EEF8] hover:to-[#E6E0F0] dark:hover:from-[#3D3248] dark:hover:to-[#31283A] active:scale-[0.975] motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]/50 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer ${BTN_SIZES[size]} ${className}`}
      {...rest}
    >
      {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : leftIcon}
      <span className="inline-flex items-center gap-1.5">{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
};

export interface FloatingGlassIconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
}

export const FloatingGlassIconButton: React.FC<FloatingGlassIconButtonProps> = ({
  label,
  active,
  className = '',
  children,
  type = 'button',
  ...rest
}) => (
  <button
    type={type}
    aria-label={label}
    title={label}
    className={`h-10 w-10 rounded-2xl inline-flex items-center justify-center transition-all duration-200 active:scale-[0.95] motion-reduce:transform-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]/50 ${
      active
        ? 'crystal-mocha-surface text-white border border-white/25'
        : 'crystal-glass text-[#4A3323] dark:text-[#F4F1F8] hover:scale-105'
    } ${className}`}
    {...rest}
  >
    {children}
  </button>
);

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'strong' | 'lavender' | 'solid' | 'platinum' | 'luxury' | 'smoked' | 'midnight';
  interactive?: boolean;
}

export const GlassCard: React.FC<GlassCardProps> = ({
  variant = 'default',
  interactive = false,
  className = '',
  children,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  ...rest
}) => {
  const { surfaceRef, handlePointerEnter, handlePointerMove, handlePointerLeave } =
    useCursorGlassReflection<HTMLDivElement>({
      disabled: !interactive,
      glowOpacity: 0.78,
    });

  const variantClass =
    variant === 'strong'
      ? 'crystal-glass-strong'
      : variant === 'platinum'
      ? 'crystal-platinum-surface'
      : variant === 'luxury'
      ? 'crystal-soft-luxury'
      : variant === 'smoked'
      ? 'crystal-smoked-glass'
      : variant === 'midnight'
      ? 'crystal-midnight-navy'
      : variant === 'lavender'
      ? 'bg-gradient-to-br from-[#E6E0F0]/80 via-[#F2EEF8]/78 to-[#E5E4E2]/70 dark:from-[#2B2333]/90 dark:via-[#241D2B]/88 dark:to-[#221A16]/90 backdrop-blur-xl border border-white/75 dark:border-white/15 shadow-[var(--glass-shadow)]'
      : variant === 'solid'
      ? 'bg-[#F8F7F5] dark:bg-[#241C18] border border-[#6F4E37]/12 dark:border-[#E5E4E2]/14 shadow-sm'
      : 'crystal-glass';

  return (
    <div
      ref={surfaceRef}
      onPointerEnter={
        interactive || onPointerEnter
          ? (e) => {
              if (interactive) handlePointerEnter(e.clientX, e.clientY);
              onPointerEnter?.(e);
            }
          : undefined
      }
      onPointerMove={
        interactive || onPointerMove
          ? (e) => {
              if (interactive) handlePointerMove(e.clientX, e.clientY);
              onPointerMove?.(e);
            }
          : undefined
      }
      onPointerLeave={
        interactive || onPointerLeave
          ? (e) => {
              if (interactive) handlePointerLeave();
              onPointerLeave?.(e);
            }
          : undefined
      }
      className={`rounded-3xl ${variantClass} ${
        interactive ? 'crystal-glass-hover crystal-specular-surface' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};

export interface GlassSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  className?: string;
  actionLabel?: string;
}

export const GlassSearchBar: React.FC<GlassSearchBarProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search restaurants, cuisines, or neighborhoods...',
  className = '',
  actionLabel = 'Search',
}) => (
  <form
    onSubmit={(e) => {
      e.preventDefault();
      onSubmit?.();
    }}
    className={`crystal-glass-strong rounded-2xl p-1.5 flex items-center gap-2 ${className}`}
  >
    <div className="flex items-center gap-2.5 flex-1 pl-3 min-w-0">
      <Search className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-sm text-[#2C1E15] dark:text-[#F4F1F8] placeholder:text-[#5A463B]/60 dark:placeholder:text-[#E5E4E2]/55 focus:outline-none"
      />
    </div>
    {onSubmit && (
      <CrystalPrimaryButton type="submit" size="sm">
        {actionLabel}
      </CrystalPrimaryButton>
    )}
  </form>
);

export interface GlassInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
}

export const GlassInput = React.forwardRef<HTMLInputElement, GlassInputProps>(
  ({ label, error, leftIcon, rightSlot, id, className = '', ...rest }, ref) => {
    const inputId = id || (label ? `glass-input-${label.toLowerCase().replace(/\s+/g, '-')}` : undefined);
    return (
      <div className="space-y-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0]"
          >
            {label}
          </label>
        )}
        <div
          className={`flex items-center gap-2.5 h-11 px-3.5 rounded-2xl bg-white/75 dark:bg-[#2A201B]/80 backdrop-blur-md border transition-all focus-within:ring-2 focus-within:ring-[#6F4E37]/35 ${
            error
              ? 'border-[#9E3A33]'
              : 'border-[#6F4E37]/18 dark:border-[#E5E4E2]/20 focus-within:border-[#6F4E37]'
          }`}
        >
          {leftIcon && <span className="text-[#6F4E37] dark:text-[#E6E0F0] shrink-0">{leftIcon}</span>}
          <input
            ref={ref}
            id={inputId}
            className={`w-full bg-transparent text-sm text-[#2C1E15] dark:text-[#F4F1F8] placeholder:text-[#5A463B]/55 dark:placeholder:text-[#E5E4E2]/50 focus:outline-none ${className}`}
            {...rest}
          />
          {rightSlot}
        </div>
        {error && <p className="text-xs font-medium text-[#9E3A33] dark:text-[#F4A6A0]">{error}</p>}
      </div>
    );
  }
);
GlassInput.displayName = 'GlassInput';

export interface GlassModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const GlassModal: React.FC<GlassModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, open]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#241811]/55 backdrop-blur-xs"
          />
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 w-full ${maxWidthClass} crystal-glass-strong rounded-3xl p-4 sm:p-6 max-h-[90vh] sm:max-h-[88vh] overflow-y-auto`}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#6F4E37]/12 dark:border-white/10">
              <div>
                <h3 className="text-lg font-bold text-[#2C1E15] dark:text-[#F4F1F8]">{title}</h3>
                {subtitle && (
                  <p className="text-xs text-[var(--role-text-muted)] mt-0.5">{subtitle}</p>
                )}
              </div>
              <FloatingGlassIconButton label="Close dialog" onClick={onClose} className="h-9 w-9">
                <X className="h-4 w-4" />
              </FloatingGlassIconButton>
            </div>
            <div className="pt-4">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export interface GlassDropdownOption {
  value: string;
  label: string;
}

export interface GlassDropdownProps {
  label?: string;
  value: string;
  options: GlassDropdownOption[];
  onChange: (value: string) => void;
  className?: string;
}

export const GlassDropdown: React.FC<GlassDropdownProps> = ({
  label,
  value,
  options,
  onChange,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const active = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      {label && (
        <span className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0] mb-1.5">
          {label}
        </span>
      )}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full h-11 px-3.5 rounded-2xl crystal-glass flex items-center justify-between gap-2 text-sm font-medium text-[#2C1E15] dark:text-[#F4F1F8] cursor-pointer"
      >
        <span className="truncate">{active?.label ?? value}</span>
        <ChevronDown
          className={`h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.16 }}
            className="absolute z-40 mt-2 w-full min-w-[180px] max-w-[calc(100vw-1.5rem)] rounded-2xl crystal-popover p-1.5 space-y-0.5 max-h-60 overflow-y-auto"
          >
            {options.map((opt) => (
              <li key={opt.value}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    opt.value === value
                      ? 'bg-[#6F4E37] text-white'
                      : 'text-[#2C1E15] dark:text-[#F4F1F8] hover:bg-[#E6E0F0]/70 dark:hover:bg-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};

export interface GlassNotificationProps {
  title: string;
  message: string;
  time?: string;
  unread?: boolean;
  onDismiss?: () => void;
}

export const GlassNotification: React.FC<GlassNotificationProps> = ({
  title,
  message,
  time,
  unread,
  onDismiss,
}) => (
  <div
    className={`rounded-2xl p-4 flex items-start justify-between gap-3 border transition-colors ${
      unread
        ? 'bg-[#E6E0F0]/75 dark:bg-[#31263B]/75 border-[#6F4E37]/25'
        : 'bg-white/60 dark:bg-white/5 border-[#6F4E37]/12 dark:border-white/10'
    }`}
  >
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">{title}</p>
        {time && <span className="text-[11px] text-[var(--role-text-muted)]">· {time}</span>}
      </div>
      <p className="text-xs text-[var(--role-text-muted)] mt-1 leading-relaxed">{message}</p>
    </div>
    {onDismiss && (
      <button
        type="button"
        onClick={onDismiss}
        aria-label={`Dismiss ${title}`}
        className="h-7 w-7 rounded-lg hover:bg-[#6F4E37]/10 inline-flex items-center justify-center shrink-0 cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    )}
  </div>
);

export interface GlassStatCardProps {
  label: string;
  value?: React.ReactNode;
  numericValue?: number;
  prefix?: string;
  suffix?: string;
  formatIndian?: boolean;
  sublabel?: string;
  trend?: string;
  icon?: React.ReactNode;
  accent?: 'mocha' | 'lavender' | 'silver';
  className?: string;
  'data-testid'?: string;
}

export const GlassStatCard: React.FC<GlassStatCardProps> = ({
  label,
  value,
  numericValue,
  prefix,
  suffix,
  formatIndian,
  sublabel,
  trend,
  icon,
  accent,
  className = '',
  'data-testid': dataTestId,
}) => (
  <GlassCard
    interactive
    variant={accent === 'lavender' ? 'lavender' : accent === 'silver' ? 'strong' : 'default'}
    data-testid={dataTestId}
    className={`p-5 ${className}`}
  >
    <div className="flex items-start justify-between gap-3">
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-[var(--role-text-muted)] truncate">{label}</p>
        <p className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1.5 tabular-nums tracking-tight whitespace-nowrap">
          {numericValue !== undefined ? (
            <AnimatedCounter
              value={numericValue}
              prefix={prefix}
              suffix={suffix}
              formatIndian={formatIndian}
            />
          ) : (
            value
          )}
        </p>
        {(sublabel || trend) && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
            {trend && (
              <span className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                {trend}
              </span>
            )}
            {sublabel && (
              <p className="text-xs font-medium text-[var(--role-text-muted)] truncate">
                {sublabel}
              </p>
            )}
          </div>
        )}
      </div>
      {icon && (
        <div className="h-10 w-10 rounded-2xl bg-[#E6E0F0]/80 dark:bg-white/10 border border-white/70 dark:border-white/15 flex items-center justify-center text-[#6F4E37] dark:text-[#E6E0F0] shrink-0">
          {icon}
        </div>
      )}
    </div>
  </GlassCard>
);

export interface CrystalTabItem {
  id: string;
  label: string;
  count?: number;
}

export interface CrystalTabNavigationProps {
  tabs: CrystalTabItem[];
  activeId: string;
  onChange: (id: string) => void;
  layoutGroupId?: string;
  className?: string;
}

export const CrystalTabNavigation: React.FC<CrystalTabNavigationProps> = ({
  tabs,
  activeId,
  onChange,
  layoutGroupId = 'crystal-tabs',
  className = '',
}) => (
  <div
    role="tablist"
    className={`inline-flex flex-wrap items-center gap-1 p-1.5 rounded-2xl crystal-glass ${className}`}
  >
    {tabs.map((tab) => {
      const active = tab.id === activeId;
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(tab.id)}
          className={`relative px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
            active
              ? 'text-white'
              : 'text-[#4A3323] dark:text-[#E5E4E2]/80 hover:text-[#2C1E15] dark:hover:text-white'
          }`}
        >
          {active && (
            <motion.span
              layoutId={layoutGroupId}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 rounded-xl crystal-mocha-surface"
            />
          )}
          <span className="relative z-10 inline-flex items-center gap-1.5">
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span className="text-[11px] opacity-80 tabular-nums">({tab.count})</span>
            )}
          </span>
        </button>
      );
    })}
  </div>
);

export interface GlassTooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  position?: 'top' | 'bottom';
  className?: string;
}

export const GlassTooltip: React.FC<GlassTooltipProps> = ({
  content,
  children,
  position = 'top',
  className = '',
}) => {
  const [visible, setVisible] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  return (
    <span
      className={`relative inline-flex items-center ${className}`}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      <AnimatePresence>
        {visible && (
          <motion.span
            role="tooltip"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: position === 'top' ? 4 : -4, scale: 0.96 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: position === 'top' ? 4 : -4, scale: 0.96 }}
            transition={{ duration: prefersReducedMotion ? 0.01 : 0.14 }}
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-50 px-3 py-1.5 rounded-xl crystal-popover text-[11px] font-semibold text-[#2C1E15] dark:text-[#F4F1F8] whitespace-nowrap shadow-lg ${
              position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
            }`}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
};

