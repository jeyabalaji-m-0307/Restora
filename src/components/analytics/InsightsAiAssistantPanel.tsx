import React, { useState } from 'react';
import { Bot, CheckCircle2, Info, Send, Sparkles } from 'lucide-react';
import { CrystalPrimaryButton, GlassCard } from '../crystal';
import type { DemoFloorTable } from '../../data/indianDemoData';
import type { InventoryItem } from '../../hooks/useRestoraEcosystem';
import type { BranchRecord } from '../../services/restora3/restora3Rules';
import {
  answerInsightsAssistantQuestion,
  SUGGESTED_INSIGHTS_QUESTIONS,
  type BusinessAnalyticsSnapshot,
  type DemoDemandForecastReport,
  type InsightsAssistantAnswer,
  type MenuIntelligenceReport,
} from '../../services/insights/restoraInsightsEngine';

export interface InsightsAiAssistantPanelProps {
  analytics: BusinessAnalyticsSnapshot;
  forecast: DemoDemandForecastReport;
  menuIntel: MenuIntelligenceReport;
  tables: DemoFloorTable[];
  inventory: InventoryItem[];
  branches: BranchRecord[];
}

export const InsightsAiAssistantPanel: React.FC<InsightsAiAssistantPanelProps> = ({
  analytics,
  forecast,
  menuIntel,
  tables,
  inventory,
  branches,
}) => {
  const [queryInput, setQueryInput] = useState('');
  const [history, setHistory] = useState<InsightsAssistantAnswer[]>(() => [
    answerInsightsAssistantQuestion({
      question: SUGGESTED_INSIGHTS_QUESTIONS[0],
      analytics,
      forecast,
      menuIntel,
      tables,
      inventory,
      branches,
    }),
  ]);

  const askQuestion = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;
    const answer = answerInsightsAssistantQuestion({
      question: trimmed,
      analytics,
      forecast,
      menuIntel,
      tables,
      inventory,
      branches,
    });
    setHistory((prev) => [answer, ...prev].slice(0, 8));
    setQueryInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askQuestion(queryInput);
  };

  return (
    <div className="space-y-5" data-testid="insights-ai-assistant">
      {/* Honest Simulated Assistant Disclosure */}
      <div className="px-4 py-3 rounded-2xl bg-[#E6E0F0]/70 dark:bg-white/8 border border-[#6F4E37]/20 flex items-start gap-2.5 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
        <Info className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
        <p>
          <strong className="font-extrabold">Simulated Business Assistant (Deterministic Mock Insights):</strong>{' '}
          Answers are computed locally from the currently filtered mock datasets ({analytics.branchLabel} · {analytics.periodLabel}). This assistant is not connected to a live AI model or production database.
        </p>
      </div>

      <GlassCard variant="strong" className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl crystal-mocha-surface text-white flex items-center justify-center shrink-0">
            <Bot className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              RESTORA Business Insights Assistant (Simulated)
            </h3>
            <p className="text-xs text-[var(--role-text-muted)]">
              Select a suggested executive question or enter a topic about dishes, demand, tables, inventory, or branches.
            </p>
          </div>
        </div>

        {/* Suggested Questions */}
        <div className="space-y-2">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--role-text-muted)]">
            Suggested Questions
          </p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_INSIGHTS_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => askQuestion(q)}
                className="px-3.5 py-2 rounded-xl bg-white/80 dark:bg-white/8 hover:bg-[#E6E0F0] dark:hover:bg-white/14 border border-[#6F4E37]/16 text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] transition cursor-pointer text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Free-text Question Input */}
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="Ask about popular dishes, peak hours, underutilized tables, stock alerts, or branches..."
            aria-label="Ask simulated business insights assistant"
            className="flex-1 h-10 px-4 rounded-xl bg-white/85 dark:bg-white/8 border border-[#6F4E37]/20 text-xs text-[#2C1E15] dark:text-[#F4F1F8] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/40"
          />
          <CrystalPrimaryButton
            type="submit"
            size="sm"
            leftIcon={<Send className="h-3.5 w-3.5" />}
          >
            Run Simulated Insight
          </CrystalPrimaryButton>
        </form>
      </GlassCard>

      {/* Deterministic Answer Stream */}
      <div className="space-y-4" data-testid="insights-assistant-responses">
        {history.map((item, idx) => (
          <GlassCard
            key={`${item.question}-${idx}`}
            variant={idx === 0 ? 'strong' : 'default'}
            className="p-5 space-y-3 border border-[#6F4E37]/16"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--role-text-muted)]">
              <span className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />
                Question: &ldquo;{item.question}&rdquo;
              </span>
              <span className="font-semibold">Simulated Deterministic Output</span>
            </div>

            <div>
              <h4 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {item.headline}
              </h4>
              <p className="text-xs text-[var(--role-text-muted)] mt-1 leading-relaxed">
                {item.summary}
              </p>
            </div>

            <ul className="space-y-1.5 text-xs text-[#2C1E15] dark:text-[#F4F1F8]">
              {item.highlights.map((bullet, bIdx) => (
                <li key={bIdx} className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            <div className="px-3.5 py-2.5 rounded-xl bg-[#E6E0F0]/55 dark:bg-white/6 text-xs">
              <span className="font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
                Recommended Demo Action:{' '}
              </span>
              <span className="text-[#2C1E15] dark:text-[#F4F1F8]">{item.recommendedAction}</span>
            </div>

            <p className="text-[10px] text-[var(--role-text-muted)]">{item.disclaimer}</p>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
