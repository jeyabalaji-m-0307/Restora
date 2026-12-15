import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import type { VisualAspectRatio } from '../../services/visualSystem/visualCatalogueRules';

export interface LuxuryPictureProps {
  src: string;
  alt: string;
  sizes?: string;
  aspectRatio?: VisualAspectRatio | 'auto';
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  parallax?: boolean;
  fallbackGradient?: string;
  fallbackLabel?: string;
  scrim?: 'none' | 'bottom' | 'cinematic' | 'subtle';
  children?: React.ReactNode;
}

const ASPECT_RATIO_CLASS: Record<VisualAspectRatio | 'auto', string> = {
  '16/9': 'aspect-[16/9]',
  '4/3': 'aspect-[4/3]',
  '3/2': 'aspect-[3/2]',
  '1/1': 'aspect-square',
  '4/5': 'aspect-[4/5]',
  '21/9': 'aspect-[21/9]',
  auto: '',
};

const DEFAULT_FALLBACK_GRADIENT =
  'linear-gradient(135deg, #241913 0%, #5E402D 52%, #C9A47B 100%)';

/**
 * Unified editorial photography primitive for RESTORA 5.0.
 * Enforces explicit aspect ratios, responsive `sizes`, lazy/eager loading,
 * `decoding="async"`, `referrerPolicy="no-referrer"`, smooth reveal animations,
 * optional scroll-parallax (disabled under prefers-reduced-motion), and
 * graceful styled fallbacks so broken images never appear.
 */
export const LuxuryPicture: React.FC<LuxuryPictureProps> = ({
  src,
  alt,
  sizes = '(min-width: 1280px) 50vw, (min-width: 768px) 60vw, 100vw',
  aspectRatio = '16/9',
  className = '',
  imgClassName = '',
  priority = false,
  parallax = false,
  fallbackGradient = DEFAULT_FALLBACK_GRADIENT,
  fallbackLabel,
  scrim = 'none',
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [parallaxOffset, setParallaxOffset] = useState(0);

  useEffect(() => {
    setFailed(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [src]);

  useEffect(() => {
    if (!parallax || prefersReducedMotion) {
      setParallaxOffset(0);
      return;
    }

    let rafId = 0;
    const updateParallax = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight || 900;
      const progress = (rect.top + rect.height / 2 - viewportHeight / 2) / viewportHeight;
      const clamped = Math.max(-1, Math.min(1, progress));
      setParallaxOffset(clamped * 18);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateParallax);
    };

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [parallax, prefersReducedMotion]);

  const scrimOverlay =
    scrim === 'cinematic'
      ? 'bg-gradient-to-t from-[#16100C]/85 via-[#16100C]/25 to-[#16100C]/10'
      : scrim === 'bottom'
        ? 'bg-gradient-to-t from-[#16100C]/78 via-[#16100C]/15 to-transparent'
        : scrim === 'subtle'
          ? 'bg-gradient-to-t from-[#16100C]/45 via-transparent to-transparent'
          : '';

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-[#241913] ${ASPECT_RATIO_CLASS[aspectRatio]} ${className}`}
      style={{ backgroundImage: fallbackGradient }}
    >
      {!failed ? (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          style={
            parallax && !prefersReducedMotion
              ? { transform: `translate3d(0, ${parallaxOffset.toFixed(1)}px, 0) scale(1.09)` }
              : undefined
          }
          className={`h-full w-full object-cover ${
            prefersReducedMotion
              ? 'opacity-100'
              : `transition-transform duration-700 ease-out ${loaded ? 'scale-100' : 'scale-[1.015]'}`
          } ${imgClassName}`}
        />
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-[#F9F6F2]/90"
          role="img"
          aria-label={alt}
        >
          <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#E6D1B8]">
            RESTORA Visual Archive
          </span>
          <span className="mt-2 max-w-[24ch] font-serif text-base font-medium leading-snug">
            {fallbackLabel || alt}
          </span>
        </div>
      )}

      {scrim !== 'none' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${scrimOverlay}`}
        />
      )}

      {children}
    </div>
  );
};
