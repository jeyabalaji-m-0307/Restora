import React from 'react';
import { motion } from 'motion/react';
import {
  BellRing,
  Check,
  FileText,
  Flame,
  ReceiptText,
  UserCheck,
  UtensilsCrossed,
} from 'lucide-react';
import { formatShortClock } from '../../services/notifications/notificationService';
import {
  getProgressPercentage,
  getStepVisualState,
} from '../../services/orders/orderService';
import {
  TRACKED_ORDER_STEPS,
  type OrderStageTimestamps,
  type TrackedOrderStatus,
} from '../../types/order';

function getStepIcon(status: TrackedOrderStatus): React.ReactNode {
  switch (status) {
    case 'order_placed':
      return <ReceiptText className="h-4 w-4" />;
    case 'accepted_by_staff':
      return <UserCheck className="h-4 w-4" />;
    case 'kot_sent':
      return <FileText className="h-4 w-4" />;
    case 'preparing':
      return <Flame className="h-4 w-4" />;
    case 'ready_to_serve':
      return <BellRing className="h-4 w-4" />;
    case 'served':
      return <UtensilsCrossed className="h-4 w-4" />;
  }
}

export interface OrderTrackingTimelineProps {
  currentStatus: TrackedOrderStatus;
  stageTimestamps: OrderStageTimestamps;
  className?: string;
}

export const OrderTrackingTimeline: React.FC<OrderTrackingTimelineProps> = ({
  currentStatus,
  stageTimestamps,
  className = '',
}) => {
  const progressPct = getProgressPercentage(currentStatus);

  return (
    <div
      className={`rounded-2xl p-4 sm:p-5 bg-white/62 dark:bg-white/5 border border-[#6F4E37]/14 dark:border-white/10 ${className}`}
      aria-label="Live order progress timeline"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
            6-Stage Order Lifecycle
          </p>
          <p className="text-[11px] text-[var(--role-text-muted)] mt-0.5">
            Tracks your order from confirmation through kitchen KOT to table service
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-[#E6E0F0]/85 dark:bg-white/10 text-[#4A3323] dark:text-[#F4F1F8] tabular-nums">
          {progressPct}% Complete
        </span>
      </div>

      {/* Desktop Horizontal Stepper (md+) */}
      <div className="hidden md:block">
        <div className="relative px-4">
          {/* Background platinum track */}
          <div className="absolute left-10 right-10 top-5 h-1 rounded-full bg-[#E5E4E2] dark:bg-white/12 overflow-hidden">
            <motion.div
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-[#6F4E37] via-[#8B6952] to-[#6F4E37]"
            />
          </div>

          <ol className="relative z-10 grid grid-cols-6 gap-2">
            {TRACKED_ORDER_STEPS.map((step) => {
              const visualState = getStepVisualState(currentStatus, step.status);
              const ts = formatShortClock(stageTimestamps[step.status]);
              const isCompleted = visualState === 'completed';
              const isCurrent = visualState === 'current';

              return (
                <li
                  key={step.status}
                  data-step-status={step.status}
                  data-step-state={visualState}
                  className="flex flex-col items-center text-center"
                >
                  <div className="relative">
                    {isCurrent && (
                      <motion.span
                        aria-hidden="true"
                        animate={{ scale: [1, 1.32, 1], opacity: [0.55, 0.15, 0.55] }}
                        transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                        className="absolute inset-0 rounded-2xl bg-[#6F4E37]/40 dark:bg-[#E6E0F0]/35"
                      />
                    )}
                    <div
                      className={`relative h-10 w-10 rounded-2xl flex items-center justify-center border transition-all duration-300 ${
                        isCompleted
                          ? 'crystal-mocha-surface text-white border-white/25'
                          : isCurrent
                          ? 'bg-[#6F4E37] text-white border-white/60 ring-4 ring-[#E6E0F0] dark:ring-[#6F4E37]/40 shadow-md'
                          : 'bg-[#E5E4E2]/85 dark:bg-[#2A221E] text-[#6F4E37]/45 dark:text-[#E5E4E2]/35 border-white/70 dark:border-white/10'
                      }`}
                    >
                      {isCompleted ? <Check className="h-4 w-4 stroke-[2.6]" /> : getStepIcon(step.status)}
                    </div>
                  </div>

                  <p
                    className={`mt-2.5 text-xs font-bold leading-tight ${
                      isCompleted || isCurrent
                        ? 'text-[#2C1E15] dark:text-[#F4F1F8]'
                        : 'text-[var(--role-text-muted)] opacity-75'
                    }`}
                  >
                    {step.label}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[var(--role-text-muted)] tabular-nums min-h-[14px]">
                    {ts || (isCurrent ? 'In progress' : 'Upcoming')}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Mobile Vertical Timeline (< md) */}
      <ol className="md:hidden space-y-0">
        {TRACKED_ORDER_STEPS.map((step, index) => {
          const visualState = getStepVisualState(currentStatus, step.status);
          const ts = formatShortClock(stageTimestamps[step.status]);
          const isCompleted = visualState === 'completed';
          const isCurrent = visualState === 'current';
          const isLast = index === TRACKED_ORDER_STEPS.length - 1;

          return (
            <li
              key={step.status}
              data-step-status={step.status}
              data-step-state={visualState}
              className="relative flex items-start gap-3.5 pb-4 last:pb-0"
            >
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[17px] top-9 bottom-0 w-0.5 rounded-full ${
                    isCompleted
                      ? 'bg-[#6F4E37]'
                      : 'bg-[#E5E4E2] dark:bg-white/15'
                  }`}
                />
              )}

              <div className="relative shrink-0">
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-xl bg-[#6F4E37]/30 animate-ping"
                  />
                )}
                <div
                  className={`relative h-9 w-9 rounded-xl flex items-center justify-center border ${
                    isCompleted
                      ? 'crystal-mocha-surface text-white border-white/25'
                      : isCurrent
                      ? 'bg-[#6F4E37] text-white border-white/60 ring-4 ring-[#E6E0F0] dark:ring-[#6F4E37]/40'
                      : 'bg-[#E5E4E2]/85 dark:bg-[#2A221E] text-[#6F4E37]/45 dark:text-[#E5E4E2]/35 border-white/70 dark:border-white/10'
                  }`}
                >
                  {isCompleted ? <Check className="h-4 w-4 stroke-[2.6]" /> : getStepIcon(step.status)}
                </div>
              </div>

              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`text-xs font-bold ${
                      isCompleted || isCurrent
                        ? 'text-[#2C1E15] dark:text-[#F4F1F8]'
                        : 'text-[var(--role-text-muted)]'
                    }`}
                  >
                    {step.label}
                  </p>
                  <span className="text-[11px] font-medium text-[var(--role-text-muted)] tabular-nums shrink-0">
                    {ts || (isCurrent ? 'Now' : 'Pending')}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--role-text-muted)] mt-0.5 leading-snug">
                  {step.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
};
