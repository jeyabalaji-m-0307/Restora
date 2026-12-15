import React from 'react';
import { CheckCircle2, CreditCard, ShieldCheck, Smartphone, Wallet } from 'lucide-react';

const cn = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ');

export interface LiquidGlassPaymentCardProps {
  title: string;
  subtitle: string;
  badge?: string;
  maskedIdentifier?: string;
  variant?: 'card' | 'upi' | 'wallet' | 'mocha';
  selected?: boolean;
  isDefault?: boolean;
  onClick?: () => void;
  actionSlot?: React.ReactNode;
  className?: string;
}

export const LiquidGlassPaymentCard: React.FC<LiquidGlassPaymentCardProps> = ({
  title,
  subtitle,
  badge,
  maskedIdentifier,
  variant = 'card',
  selected = false,
  isDefault = false,
  onClick,
  actionSlot,
  className,
}) => {
  const Icon =
    variant === 'upi' ? Smartphone : variant === 'wallet' ? Wallet : CreditCard;

  const isMocha = variant === 'mocha';

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={cn(
        'relative rounded-3xl p-4 sm:p-5 transition-all crystal-sheen',
        isMocha
          ? 'crystal-mocha-surface text-white border border-white/20'
          : 'crystal-glass-strong text-[#2C1E15] dark:text-[#F4F1F8]',
        selected &&
          !isMocha &&
          'ring-2 ring-[#6F4E37] dark:ring-[#E6E0F0] border-[#6F4E37]/40',
        onClick && 'cursor-pointer crystal-glass-hover',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={cn(
              'h-11 w-11 rounded-2xl flex items-center justify-center shrink-0',
              isMocha
                ? 'bg-white/15 text-white'
                : 'bg-[#E6E0F0]/85 dark:bg-white/10 text-[#6F4E37] dark:text-[#E6E0F0]'
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-sm font-extrabold truncate">{title}</p>
              {isDefault && (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold',
                    isMocha
                      ? 'bg-white/20 text-white'
                      : 'bg-[#6F4E37]/12 dark:bg-[#E6E0F0]/15 text-[#4A3323] dark:text-[#E6E0F0]'
                  )}
                >
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  Default
                </span>
              )}
            </div>
            <p
              className={cn(
                'text-xs mt-0.5 truncate',
                isMocha ? 'text-white/80' : 'text-[var(--role-text-muted)]'
              )}
            >
              {subtitle}
            </p>
          </div>
        </div>

        {badge && (
          <span
            className={cn(
              'px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider shrink-0',
              isMocha
                ? 'bg-white/18 text-white'
                : 'bg-[#E5E4E2]/80 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]'
            )}
          >
            {badge}
          </span>
        )}
      </div>

      {maskedIdentifier && (
        <div className="mt-4 pt-3 border-t border-current/10 flex items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold tracking-wider tabular-nums">
            {maskedIdentifier}
          </span>
          <span
            className={cn(
              'inline-flex items-center gap-1 text-[10px] font-semibold',
              isMocha ? 'text-white/75' : 'text-[var(--role-text-muted)]'
            )}
          >
            <ShieldCheck className="h-3 w-3" />
            Demo Tokenized
          </span>
        </div>
      )}

      {actionSlot && <div className="mt-3 pt-2.5 border-t border-current/10">{actionSlot}</div>}
    </div>
  );
};
