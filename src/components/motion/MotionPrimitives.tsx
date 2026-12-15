import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MapPin } from 'lucide-react';
import type { MediaAsset } from '../../config/media';

/* ============================================================================
   1. 3D TILT CARD (Mouse-tracking perspective tilt + moving glare highlight)
   ============================================================================ */
interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTiltDeg?: number;
}

export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  maxTiltDeg = 7,
}) => {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState('perspective(1000px) rotateX(0deg) rotateY(0deg)');
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateY = (px - 0.5) * (maxTiltDeg * 2);
    const rotateX = (0.5 - py) * (maxTiltDeg * 2);
    setTransform(
      `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`
    );
    setGlare({ x: px * 100, y: py * 100, opacity: 0.22 });
  };

  const handleMouseLeave = () => {
    setTransform('perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)');
    setGlare((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform,
        transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
        willChange: 'transform',
      }}
      className={`relative ${className}`}
    >
      {children}
      {!prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-200"
          style={{
            opacity: glare.opacity,
            background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.65), transparent 62%)`,
          }}
        />
      )}
    </div>
  );
};

/* ============================================================================
   2. CINEMATIC LIVE-PHOTO / VIDEO BACKGROUND (Ken Burns crossfade + blur-up)
   ============================================================================ */
interface CinematicBackgroundProps {
  slides: MediaAsset[];
  intervalMs?: number;
  overlayClassName?: string;
  showCaption?: boolean;
  captionPosition?: 'bottom-left' | 'bottom-right' | 'top-left';
  className?: string;
}

export const CinematicBackground: React.FC<CinematicBackgroundProps> = ({
  slides,
  intervalMs = 7500,
  overlayClassName = 'bg-gradient-to-r from-[#120D0B]/85 via-[#120D0B]/55 to-[#120D0B]/30',
  showCaption = true,
  captionPosition = 'bottom-left',
  className = '',
}) => {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [failedMap, setFailedMap] = useState<Record<string, boolean>>({});
  const [loadedMap, setLoadedMap] = useState<Record<string, boolean>>({});

  // Pause slideshow & video when off-screen
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setIsVisible(Boolean(entry?.isIntersecting)),
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (!isVisible || prefersReduced) {
      vid.pause();
    } else {
      vid.play().catch(() => {
        // Autoplay policy fallback — poster image remains visible
      });
    }
  }, [isVisible, prefersReduced, activeIndex]);

  useEffect(() => {
    if (slides.length <= 1 || !isVisible || prefersReduced) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs, isVisible, prefersReduced, slides.length]);

  const current = slides[activeIndex] ?? slides[0];
  if (!current) return null;

  const captionPosClass =
    captionPosition === 'bottom-right'
      ? 'bottom-5 right-5'
      : captionPosition === 'top-left'
      ? 'top-5 left-5'
      : 'bottom-5 left-5';

  return (
    <div
      ref={containerRef}
      className={`absolute inset-0 overflow-hidden select-none ${className}`}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReduced ? 0.01 : 1.1, ease: 'easeInOut' }}
          className="absolute inset-0"
          style={{ background: current.fallbackGradient }}
        >
          {/* Blur-up placeholder layer */}
          {!loadedMap[current.id] && !failedMap[current.id] && (
            <img
              src={current.blurDataUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover scale-105 blur-xl opacity-80"
            />
          )}

          {/* Optional muted looping ambient video if user populates videoSources */}
          {current.videoSources && !prefersReduced ? (
            <video
              ref={videoRef}
              autoPlay
              muted
              loop
              playsInline
              poster={current.src}
              className="w-full h-full object-cover"
            >
              {current.videoSources.webm && (
                <source src={current.videoSources.webm} type="video/webm" />
              )}
              {current.videoSources.mp4 && (
                <source src={current.videoSources.mp4} type="video/mp4" />
              )}
            </video>
          ) : (
            !failedMap[current.id] && (
              <img
                src={current.src}
                srcSet={current.srcSet}
                sizes={current.sizes ?? '100vw'}
                alt={current.alt}
                loading="eager"
                referrerPolicy="no-referrer"
                onLoad={() => setLoadedMap((prev) => ({ ...prev, [current.id]: true }))}
                onError={() => setFailedMap((prev) => ({ ...prev, [current.id]: true }))}
                className={`w-full h-full object-cover transition-opacity duration-700 ${
                  loadedMap[current.id] ? 'opacity-100' : 'opacity-0'
                } ${!prefersReduced && isVisible ? 'animate-ken-burns' : ''}`}
              />
            )
          )}
        </motion.div>
      </AnimatePresence>

      {/* Contrast scrim */}
      <div className={`absolute inset-0 ${overlayClassName}`} aria-hidden="true" />

      {/* Floating location caption */}
      {showCaption && (
        <div
          className={`absolute ${captionPosClass} z-10 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/45 backdrop-blur-md border border-white/15 text-xs font-medium text-white/95 shadow-lg`}
        >
          <MapPin className="h-3.5 w-3.5 text-[#F5A524] shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">{current.caption}</span>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   3. RESILIENT RESPONSIVE PHOTO (Lazy blur-up + fallback gradient)
   ============================================================================ */
interface ResponsiveMediaImageProps {
  asset?: MediaAsset;
  src?: string | null;
  alt: string;
  className?: string;
}

export const ResponsiveMediaImage: React.FC<ResponsiveMediaImageProps> = ({
  asset,
  src,
  alt,
  className = '',
}) => {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const resolvedSrc = asset?.src ?? src ?? '';

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background:
          asset?.fallbackGradient ??
          'linear-gradient(135deg, #2A1D17 0%, #6D3D2B 55%, #D98A4A 100%)',
      }}
    >
      {asset?.blurDataUrl && !loaded && !failed && (
        <img
          src={asset.blurDataUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover blur-lg scale-105"
        />
      )}
      {resolvedSrc && !failed ? (
        <img
          src={resolvedSrc}
          srcSet={asset?.srcSet}
          sizes={asset?.sizes}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`w-full h-full object-cover transition-opacity duration-500 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <div className="w-full h-full flex items-end p-4 text-xs font-semibold text-white/90">
          {asset?.location ?? alt}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   4. ANIMATED NUMBER COUNTER (tabular numerals, reduced-motion aware)
   ============================================================================ */
export const AnimatedCounter: React.FC<{
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  formatIndian?: boolean;
}> = ({ value, prefix = '', suffix = '', durationMs = 700, formatIndian = false }) => {
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [durationMs, prefersReduced, value]);

  const formatted = formatIndian
    ? new Intl.NumberFormat('en-IN').format(display)
    : display.toLocaleString();

  return (
    <span className="tabular-nums">
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};

/* ============================================================================
   5. SCROLL REVEAL & PAGE TRANSITION
   ============================================================================ */
export const ScrollReveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
}> = ({ children, delay = 0, className = '' }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const PageTransition: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};
