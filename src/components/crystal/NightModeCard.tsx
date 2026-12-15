import React from 'react';
import { Moon, Sparkles, Sun } from 'lucide-react';
import { GlassCard } from './LiquidCrystal';
import { useTheme } from '../../hooks/useTheme';

export const NightModeCard: React.FC = () => {
  const { mode, toggleMode } = useTheme();
  const isDark = mode === 'dark';

  return (
    <GlassCard
      variant="strong"
      data-testid="restora-night-mode-card"
      className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="flex items-start gap-3.5">
        <div className="h-11 w-11 rounded-2xl crystal-mocha-surface text-white flex items-center justify-center shrink-0">
          {isDark ? (
            <Moon className="h-5 w-5 text-[#E6E0F0]" />
          ) : (
            <Sun className="h-5 w-5 text-[#E6E0F0]" />
          )}
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm sm:text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              RESTORA Night Mode
            </h3>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E6E0F0]/80 dark:bg-white/12 text-[10px] font-extrabold uppercase tracking-wider text-[#4A3323] dark:text-[#E6E0F0]">
              <Sparkles className="h-3 w-3" />
              {isDark ? 'Night Active' : 'Daylight Active'}
            </span>
          </div>
          <p className="text-xs text-[var(--role-text-muted)] leading-relaxed max-w-lg">
            Switch seamlessly between Liquid Crystal Daylight and Deep Espresso Night Mode with
            translucent dark glass surfaces, warm Mocha accents, and soft Pale Lavender reflections.
          </p>
        </div>
      </div>

      <div className="inline-flex items-center p-1 rounded-2xl bg-[#E5E4E2]/70 dark:bg-white/8 border border-[#6F4E37]/15 dark:border-white/12 shrink-0 self-start sm:self-center">
        <button
          type="button"
          data-testid="night-mode-light-btn"
          onClick={() => isDark && toggleMode()}
          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer ${
            !isDark
              ? 'crystal-mocha-surface text-white shadow-sm'
              : 'text-[#E6E0F0]/80 hover:text-white'
          }`}
        >
          <Sun className="h-3.5 w-3.5" />
          Light
        </button>
        <button
          type="button"
          data-testid="night-mode-dark-btn"
          onClick={() => !isDark && toggleMode()}
          className={`px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer ${
            isDark
              ? 'crystal-mocha-surface text-white shadow-sm'
              : 'text-[#4A3323]/80 hover:text-[#2C1E15]'
          }`}
        >
          <Moon className="h-3.5 w-3.5" />
          Night Mode
        </button>
      </div>
    </GlassCard>
  );
};
