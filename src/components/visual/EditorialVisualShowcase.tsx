import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Expand, MapPin, X } from 'lucide-react';
import {
  VISUAL_CATEGORY_METADATA,
  type VisualCatalogueEntry,
} from '../../services/visualSystem/visualCatalogueRules';
import { LuxuryPicture } from './LuxuryPicture';

interface EditorialVisualShowcaseProps {
  eyebrow?: string;
  heading: string;
  subheading?: string;
  entries: VisualCatalogueEntry[];
  ctaLabel?: string;
  ctaHref?: string;
}

/**
 * Asymmetric luxury editorial photo showcase with an oversized architectural lead
 * frame, curated secondary studies, and a quiet fullscreen gallery preview modal.
 */
export const EditorialVisualShowcase: React.FC<EditorialVisualShowcaseProps> = ({
  eyebrow = 'Editorial Visual Anthology',
  heading,
  subheading,
  entries,
  ctaLabel,
  ctaHref,
}) => {
  const prefersReduced = useReducedMotion();
  const [lightboxEntry, setLightboxEntry] = useState<VisualCatalogueEntry | null>(null);

  useEffect(() => {
    if (!lightboxEntry) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxEntry(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxEntry]);

  if (entries.length === 0) return null;

  const [lead, ...secondary] = entries;

  return (
    <section className="mx-auto max-w-[1340px] px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#8A654A] dark:text-[#D9BE96]">
            {eyebrow}
          </p>
          <h2 className="mt-2 font-editorial text-3xl font-semibold tracking-tight text-[#2A1E17] dark:text-[#F5F2F8] sm:text-4xl">
            {heading}
          </h2>
          {subheading && (
            <p className="mt-2.5 text-sm leading-relaxed text-[#6B5444] dark:text-[#E5E4E2]/78 sm:text-base">
              {subheading}
            </p>
          )}
        </div>
        {ctaLabel && ctaHref && (
          <Link
            to={ctaHref}
            className="inline-flex items-center gap-2 self-start rounded-full crystal-glass px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[#4E3423] dark:text-[#E6E0F0] transition hover:border-[#6F4E37] hover:bg-[#6F4E37] hover:text-white md:self-auto"
          >
            {ctaLabel}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {/* Asymmetric Editorial Bento Composition */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-5">
        {/* Oversized Architectural Lead Frame */}
        <motion.article
          initial={prefersReduced ? false : { opacity: 0.92, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.02 }}
          transition={{ duration: 0.45 }}
          className="group relative overflow-hidden rounded-3xl border border-[#6F4E37]/15 shadow-[0_18px_45px_rgba(42,30,23,0.12)] md:col-span-7 md:row-span-2"
        >
          <LuxuryPicture
            src={lead.src}
            alt={lead.alt}
            sizes="(min-width: 1024px) 58vw, 100vw"
            aspectRatio="auto"
            parallax
            fallbackGradient={lead.fallbackGradient}
            fallbackLabel={lead.title}
            scrim="cinematic"
            className="h-[340px] w-full sm:h-[420px] md:h-full md:min-h-[520px]"
            imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          >
            <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5">
              <span className="rounded-full bg-[#1C140F]/55 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F5EDE4] backdrop-blur-md">
                {VISUAL_CATEGORY_METADATA[lead.category].label}
              </span>
              <button
                type="button"
                onClick={() => setLightboxEntry(lead)}
                aria-label={`Inspect ${lead.title} photograph`}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1C140F]/55 text-[#F5EDE4] backdrop-blur-md transition hover:bg-[#6F4E37]"
              >
                <Expand className="h-4 w-4" />
              </button>
            </div>
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.18em] text-[#E9D5BC]">
                <MapPin className="h-3.5 w-3.5" />
                {lead.location}
              </p>
              <h3 className="mt-1.5 font-editorial text-2xl font-semibold text-white sm:text-3xl">
                {lead.title}
              </h3>
              <p className="mt-1.5 max-w-lg text-sm text-white/85">{lead.subtitle}</p>
              {lead.ctaHref && (
                <Link
                  to={lead.ctaHref}
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F6E6D3] underline-offset-4 hover:underline"
                >
                  Explore Experience
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </LuxuryPicture>
        </motion.article>

        {/* Secondary Cropped Editorial Studies */}
        {secondary.slice(0, 2).map((entry, idx) => (
          <motion.article
            key={entry.id}
            initial={prefersReduced ? false : { opacity: 0.92, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.02 }}
            transition={{ duration: 0.45, delay: 0.05 * (idx + 1) }}
            className="group relative overflow-hidden rounded-3xl border border-[#6F4E37]/15 shadow-[0_14px_34px_rgba(42,30,23,0.1)] md:col-span-5"
          >
            <LuxuryPicture
              src={entry.src}
              alt={entry.alt}
              sizes="(min-width: 1024px) 42vw, 100vw"
              aspectRatio="16/9"
              fallbackGradient={entry.fallbackGradient}
              fallbackLabel={entry.title}
              scrim="bottom"
              className="h-full min-h-[248px] w-full"
              imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.05]"
            >
              <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
                <span className="rounded-full bg-[#1C140F]/55 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F5EDE4] backdrop-blur-md">
                  {VISUAL_CATEGORY_METADATA[entry.category].label}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxEntry(entry)}
                  aria-label={`Inspect ${entry.title} photograph`}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1C140F]/55 text-[#F5EDE4] backdrop-blur-md transition hover:bg-[#6F4E37]"
                >
                  <Expand className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5">
                <h3 className="font-editorial text-xl font-semibold text-white">{entry.title}</h3>
                <p className="mt-1 text-xs text-white/85">{entry.subtitle}</p>
              </div>
            </LuxuryPicture>
          </motion.article>
        ))}

        {/* Bottom 3-Column Strip for Bespoke Seating, Culinary Plating, Desserts & Cocktails */}
        {secondary.slice(2, 5).map((entry, idx) => (
          <motion.article
            key={entry.id}
            initial={prefersReduced ? false : { opacity: 0.92, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.02 }}
            transition={{ duration: 0.45, delay: 0.05 * (idx + 1) }}
            className="group relative overflow-hidden rounded-3xl border border-[#6F4E37]/15 shadow-[0_12px_30px_rgba(42,30,23,0.09)] md:col-span-4"
          >
            <LuxuryPicture
              src={entry.src}
              alt={entry.alt}
              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
              aspectRatio="4/3"
              fallbackGradient={entry.fallbackGradient}
              fallbackLabel={entry.title}
              scrim="bottom"
              imgClassName="transition-transform duration-700 ease-out group-hover:scale-[1.05]"
            >
              <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
                <span className="rounded-full bg-[#1C140F]/55 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#F5EDE4] backdrop-blur-md">
                  {VISUAL_CATEGORY_METADATA[entry.category].label}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxEntry(entry)}
                  aria-label={`Inspect ${entry.title} photograph`}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1C140F]/55 text-[#F5EDE4] backdrop-blur-md transition hover:bg-[#6F4E37]"
                >
                  <Expand className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5">
                <h3 className="font-serif text-lg font-semibold text-white">{entry.title}</h3>
                <p className="mt-1 text-xs text-white/85">{entry.subtitle}</p>
                {entry.ctaHref && (
                  <Link
                    to={entry.ctaHref}
                    className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F4E3CF] hover:underline"
                  >
                    Discover
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </LuxuryPicture>
          </motion.article>
        ))}
      </div>

      {/* Quiet Editorial Lightbox Modal */}
      {lightboxEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxEntry.title}
          onClick={() => setLightboxEntry(null)}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#140F0B]/92 p-4 backdrop-blur-md sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl overflow-hidden rounded-3xl border border-white/15 bg-[#1D1510] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxEntry(null)}
              aria-label="Close photograph preview"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md transition hover:bg-[#6F4E37]"
            >
              <X className="h-5 w-5" />
            </button>
            <LuxuryPicture
              src={lightboxEntry.src}
              alt={lightboxEntry.alt}
              aspectRatio="16/9"
              priority
              sizes="100vw"
              fallbackGradient={lightboxEntry.fallbackGradient}
              className="max-h-[72vh] w-full"
            />
            <div className="flex flex-col justify-between gap-3 px-6 py-5 sm:flex-row sm:items-center">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D7B996]">
                  {VISUAL_CATEGORY_METADATA[lightboxEntry.category].label} · {lightboxEntry.location}
                </p>
                <h3 className="mt-1 font-serif text-xl font-semibold text-white">
                  {lightboxEntry.title}
                </h3>
                <p className="mt-0.5 text-sm text-white/75">{lightboxEntry.subtitle}</p>
              </div>
              {lightboxEntry.ctaHref && (
                <Link
                  to={lightboxEntry.ctaHref}
                  onClick={() => setLightboxEntry(null)}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#6F4E37] px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:bg-[#8A654A]"
                >
                  Open Destination
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
