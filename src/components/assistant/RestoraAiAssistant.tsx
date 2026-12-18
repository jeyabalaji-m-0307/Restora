import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowUpRight,
  Building2,
  CalendarCheck,
  ChefHat,
  Clock,
  Compass,
  MapPin,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Star,
  Utensils,
  X,
} from 'lucide-react';
import { isDemoModeEnabled } from '../../config/environment';
import { formatINR } from '../../data/indianDemoData';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import { livePlatformService } from '../../services/livePlatformService';
import { localRestoraAiService } from '../../services/ai/restoraAiEngine';
import {
  CONCIERGE_LOCATIONS,
  RESTORA_AI_SUGGESTED_PROMPTS,
  type RestoraAiMessage,
} from '../../services/ai/restoraAiTypes';
import { LUXURY_HOTEL_MEDIA } from '../../config/media';

const FALLBACK_CONCIERGE_IMG = LUXURY_HOTEL_MEDIA.fine_dining_hero.src;
const AI_HISTORY_SESSION_KEY = 'restora_ai_chat_history_v1';
const DIETARY_FILTER_MODES = ['All', 'Vegetarian', 'Signature Dishes', 'Luxury Hotels'] as const;
type DietaryFilterMode = (typeof DIETARY_FILTER_MODES)[number];

function loadSessionMessages(): RestoraAiMessage[] {
  if (typeof window === 'undefined' || !window.sessionStorage) return [];
  try {
    const raw = window.sessionStorage.getItem(AI_HISTORY_SESSION_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed.slice(-20) as RestoraAiMessage[]) : [];
  } catch {
    return [];
  }
}

export const RestoraAiAssistant: React.FC = () => {
  const navigate = useNavigate();
  const prefersReduced = useReducedMotion();
  const { bookings, orders, tables } = useOrderTracking();
  const { tasteProfile } = useRestora3Ecosystem();

  const [open, setOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<string>('All Cities');
  const [dietFilter, setDietFilter] = useState<DietaryFilterMode>('All');
  const [messages, setMessages] = useState<RestoraAiMessage[]>(loadSessionMessages);
  const [isTyping, setIsTyping] = useState(false);
  const [listening, setListening] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const streamTimerRef = useRef<number | null>(null);

  const { restaurants, hotels, menuItems } = useLiveCatalog();

  useEffect(() => {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    try {
      window.sessionStorage.setItem(AI_HISTORY_SESSION_KEY, JSON.stringify(messages.slice(-20)));
    } catch {
      // Ignore quota errors
    }
  }, [messages]);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current !== null) {
        window.clearInterval(streamTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const streamAssistantMessage = (finalMsg: RestoraAiMessage) => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }

    const fullText = finalMsg.text ?? '';
    const words = fullText.split(/\s+/);
    if (prefersReduced || words.length <= 6) {
      setMessages((prev) => [...prev, finalMsg]);
      setIsTyping(false);
      return;
    }

    const draftMsg: RestoraAiMessage = { ...finalMsg, text: words.slice(0, 4).join(' ') };
    setMessages((prev) => [...prev, draftMsg]);
    let idx = 4;
    streamTimerRef.current = window.setInterval(() => {
      idx = Math.min(words.length, idx + 5);
      const nextText = words.slice(0, idx).join(' ');
      setMessages((prev) =>
        prev.map((m) => (m.id === finalMsg.id ? { ...m, text: nextText } : m))
      );
      if (idx >= words.length) {
        if (streamTimerRef.current !== null) {
          window.clearInterval(streamTimerRef.current);
          streamTimerRef.current = null;
        }
        setIsTyping(false);
      }
    }, 32);
  };

  const sendQuery = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    const filterSuffix =
      dietFilter === 'Vegetarian'
        ? ' (focus on vegetarian dishes)'
        : dietFilter === 'Signature Dishes'
        ? ' (focus on chef signature courses)'
        : dietFilter === 'Luxury Hotels'
        ? ' (focus on luxury hotel properties)'
        : '';
    const groundedPrompt = `${trimmed}${filterSuffix}`;

    const userMsg: RestoraAiMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    const filteredMenu =
      dietFilter === 'Vegetarian'
        ? menuItems.filter((m) => m.dietary === 'veg' || m.dietary === 'vegan')
        : dietFilter === 'Signature Dishes'
        ? menuItems.filter((m) => m.is_featured)
        : menuItems;

    const buildLiveGroundedReply = (overrideText?: string): RestoraAiMessage => {
      const grounded = localRestoraAiService.respond(groundedPrompt, {
        restaurants,
        hotels,
        menuItems: filteredMenu,
        tables,
        selectedLocation,
        tasteProfile,
        tasteCuisines: tasteProfile.favoriteCuisines,
        tasteAmbience: tasteProfile.ambience,
        // Privacy boundary: only pass the active customer session's own bookings and orders
        customerBookings: bookings.slice(0, 3),
        customerOrders: orders.slice(0, 3),
      });
      return {
        ...grounded,
        text: overrideText && overrideText.trim().length > 0 ? overrideText : grounded.text,
      };
    };

    if (!isDemoModeEnabled()) {
      void livePlatformService
        .askRestoraAi({
          message: groundedPrompt,
          city: selectedLocation === 'All Cities' ? undefined : selectedLocation,
        })
        .then((res) => {
          const isFallback =
            res.providerMode === 'error_fallback' || res.providerMode === 'unconfigured';
          const replyMsg = buildLiveGroundedReply(isFallback ? undefined : res.reply);
          streamAssistantMessage(replyMsg);
        })
        .catch(() => {
          streamAssistantMessage(
            buildLiveGroundedReply(
              restaurants.length > 0
                ? undefined
                : 'RESTORA AI Concierge is temporarily unreachable. Please check your connection or browse verified venues directly.'
            )
          );
        });
      return;
    }

    const delay = prefersReduced ? 40 : 220;
    window.setTimeout(() => {
      streamAssistantMessage(buildLiveGroundedReply());
    }, delay);
  };

  const handleVoicePrompt = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setListening(true);
      window.setTimeout(() => {
        setListening(false);
        sendQuery('Discover hotels with fine dining.');
      }, 420);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      setListening(true);
      rec.onresult = (event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        setListening(false);
        if (transcript) {
          sendQuery(transcript);
        }
      };
      rec.onerror = () => {
        setListening(false);
        sendQuery('Find a luxury restaurant.');
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      sendQuery('Find a luxury restaurant.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuery(input);
  };

  const navigateAndCloseIfMobile = (to: string) => {
    navigate(to);
    if (window.innerWidth < 640) {
      setOpen(false);
    }
  };

  const tasteSummaryText = useMemo(() => {
    const parts: string[] = [];
    if (tasteProfile.favoriteCuisines.length > 0) {
      parts.push(tasteProfile.favoriteCuisines.slice(0, 2).join(', '));
    }
    if (tasteProfile.preferredDestinations && tasteProfile.preferredDestinations.length > 0) {
      parts.push(tasteProfile.preferredDestinations.slice(0, 2).join(' · '));
    }
    return parts.join(' • ') || 'Default luxury dining profile';
  }, [tasteProfile]);

  return (
    <>
      {/* Floating Liquid Glass Launcher */}
      <AnimatePresence>
        {!open && (
          <motion.button
            type="button"
            data-testid="restora-ai-launcher"
            aria-label="Open RESTORA AI Concierge"
            aria-expanded={open}
            initial={prefersReduced ? false : { opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 12 }}
            whileHover={prefersReduced ? undefined : { y: -2 }}
            whileTap={prefersReduced ? undefined : { scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 26 }}
            onClick={() => setOpen(true)}
            className="fixed bottom-20 md:bottom-5 right-3 sm:right-5 z-40 h-11 sm:h-13 pl-3 pr-3.5 sm:pl-4 sm:pr-5 rounded-full crystal-mocha-surface text-white shadow-[0_18px_40px_rgba(44,30,21,0.34)] border border-white/25 inline-flex items-center gap-2 sm:gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37] focus-visible:ring-offset-2"
          >
            <span className="h-7 w-7 sm:h-8 sm:w-8 rounded-full bg-white/18 backdrop-blur-md flex items-center justify-center">
              <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#E6E0F0]" aria-hidden="true" />
            </span>
            <span className="text-left leading-tight">
              <span className="block text-[11px] sm:text-xs font-extrabold tracking-wide">RESTORA AI</span>
              <span className="hidden sm:block text-[10px] text-[#E6E0F0]/90 font-medium">
                Hospitality Concierge
              </span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Desktop Expandable Side Panel / Mobile Full-Screen Experience */}
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="RESTORA AI Concierge"
            data-testid="restora-ai-panel"
            data-expanded={isExpanded ? 'true' : 'false'}
            initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            className={`fixed inset-0 sm:inset-auto z-50 sm:rounded-3xl crystal-glass-strong border border-white/75 dark:border-white/15 shadow-[0_28px_72px_rgba(44,30,21,0.36)] flex flex-col overflow-hidden transition-[width,height,top,bottom,right] duration-300 ${
              isExpanded
                ? 'sm:top-4 sm:bottom-4 sm:right-4 sm:w-[580px] sm:max-w-[94vw] sm:h-auto'
                : 'sm:bottom-5 sm:right-5 sm:w-[440px] sm:max-w-[94vw] sm:h-[670px] sm:max-h-[86vh]'
            }`}
          >
            {/* Header */}
            <header className="px-5 py-4 border-b border-[#6F4E37]/14 dark:border-white/12 bg-gradient-to-r from-[#6F4E37]/12 via-[#E6E0F0]/45 to-transparent dark:from-[#6F4E37]/25 dark:via-white/5 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-2xl crystal-mocha-surface text-white flex items-center justify-center shrink-0">
                  <Sparkles className="h-5 w-5 text-[#E6E0F0]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8] whitespace-nowrap">
                      RESTORA AI Concierge
                    </h2>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]/80 whitespace-nowrap">
                      {isDemoModeEnabled() ? '· Preview' : '· Live Grounded'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--role-text-muted)] truncate">
                    Hotels, dining rooms, occasions &amp; seating times
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (streamTimerRef.current !== null) {
                        window.clearInterval(streamTimerRef.current);
                        streamTimerRef.current = null;
                      }
                      setIsTyping(false);
                      setMessages([]);
                      try {
                        window.sessionStorage?.removeItem(AI_HISTORY_SESSION_KEY);
                      } catch {
                        // ignore
                      }
                    }}
                    aria-label="Reset conversation"
                    title="Reset conversation"
                    className="h-9 w-9 rounded-xl crystal-glass inline-flex items-center justify-center text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#E6E0F0]/75 dark:hover:bg-white/12 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  data-testid="restora-ai-expand"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  aria-label={isExpanded ? 'Compact side panel' : 'Expand side panel'}
                  title={isExpanded ? 'Compact side panel' : 'Expand side panel'}
                  className="hidden sm:inline-flex h-9 w-9 rounded-xl crystal-glass items-center justify-center text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#E6E0F0]/75 dark:hover:bg-white/12 cursor-pointer"
                >
                  {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  data-testid="restora-ai-close"
                  onClick={() => setOpen(false)}
                  aria-label="Close RESTORA AI Concierge"
                  className="h-9 w-9 rounded-xl crystal-glass inline-flex items-center justify-center text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#E6E0F0]/75 dark:hover:bg-white/12 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Manual Dining City & Dietary Context Strip */}
            <div className="px-4 py-2 border-b border-[#6F4E37]/10 dark:border-white/10 bg-white/50 dark:bg-white/[0.03] space-y-1.5 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <MapPin className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mr-0.5" />
                {CONCIERGE_LOCATIONS.map((city) => {
                  const active = selectedLocation === city;
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setSelectedLocation(city)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap transition cursor-pointer ${
                        active
                          ? 'crystal-mocha-surface text-white shadow-sm'
                          : 'bg-[#E6E0F0]/60 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#E6E0F0]'
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <Utensils className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mr-0.5" />
                {DIETARY_FILTER_MODES.map((modeOption) => {
                  const active = dietFilter === modeOption;
                  return (
                    <button
                      key={modeOption}
                      type="button"
                      onClick={() => setDietFilter(modeOption)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap transition cursor-pointer ${
                        active
                          ? 'bg-[#6F4E37]/18 dark:bg-[#E6E0F0]/22 text-[#3B281B] dark:text-white border border-[#6F4E37]/30 dark:border-[#E6E0F0]/35'
                          : 'text-[var(--role-text-muted)] hover:text-[#2C1E15] dark:hover:text-white'
                      }`}
                    >
                      {modeOption}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Taste Profile Sync Strip */}
            <div className="px-4 py-1.5 border-b border-[#6F4E37]/8 dark:border-white/8 bg-[#E6E0F0]/35 dark:bg-white/[0.02] flex items-center justify-between gap-2 text-[11px] shrink-0">
              <div className="flex items-center gap-1.5 min-w-0 text-[var(--role-text-muted)]">
                <SlidersHorizontal className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
                <span className="truncate">Taste Profile: {tasteSummaryText}</span>
              </div>
              <button
                type="button"
                onClick={() => navigateAndCloseIfMobile('/explore?tab=planner')}
                className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Edit
              </button>
            </div>

            {/* Scrollable Conversation Area */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4"
            >
              {messages.length === 0 ? (
                /* Welcome Experience */
                <div className="space-y-5 py-1">
                  <div className="rounded-3xl p-5 bg-gradient-to-br from-white/85 via-[#E6E0F0]/55 to-[#E5E4E2]/60 dark:from-white/8 dark:via-[#2E2538]/75 dark:to-white/4 border border-[#6F4E37]/15 dark:border-white/12 space-y-2">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                      <Compass className="h-3.5 w-3.5" />
                      <span>RESTORA Intelligence</span>
                    </div>
                    <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      How may we curate your evening?
                    </h3>
                    <p className="text-xs sm:text-[13px] text-[var(--role-text-muted)] leading-relaxed">
                      Ask for luxury hotels, signature dining rooms, special occasion itineraries,
                      vegetarian menus, group seating, or open reservation times.
                    </p>
                  </div>

                  {/* Exact 6 Intelligent Suggested Prompts */}
                  <div className="space-y-2">
                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-[var(--role-text-muted)] px-1">
                      Suggested Prompts
                    </p>
                    <div className="grid grid-cols-1 gap-2">
                      {RESTORA_AI_SUGGESTED_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => sendQuery(prompt)}
                          className="text-left px-3.5 py-2.5 rounded-2xl bg-white/80 dark:bg-white/8 hover:bg-[#E6E0F0]/80 dark:hover:bg-white/14 border border-[#6F4E37]/16 dark:border-white/12 text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center justify-between gap-2 transition cursor-pointer"
                        >
                          <span>{prompt}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 opacity-75" />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Quick Live Shortcuts */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => sendQuery('Track my current order.')}
                      className="p-3 rounded-2xl bg-[#E6E0F0]/65 dark:bg-white/6 border border-[#6F4E37]/14 text-left hover:border-[#6F4E37]/40 transition cursor-pointer"
                    >
                      <ChefHat className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
                      <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1.5">
                        Track My Order
                      </p>
                      <p className="text-[10px] text-[var(--role-text-muted)]">
                        Kitchen &amp; KOT timeline
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => sendQuery('Show my upcoming bookings.')}
                      className="p-3 rounded-2xl bg-[#E6E0F0]/65 dark:bg-white/6 border border-[#6F4E37]/14 text-left hover:border-[#6F4E37]/40 transition cursor-pointer"
                    >
                      <CalendarCheck className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
                      <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1.5">
                        My Reservations
                      </p>
                      <p className="text-[10px] text-[var(--role-text-muted)]">
                        Booking codes &amp; tables
                      </p>
                    </button>
                  </div>
                </div>
              ) : (
                /* Conversation Thread */
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col gap-2.5 ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-xs sm:text-[13px] leading-relaxed ${
                        msg.role === 'user'
                          ? 'crystal-mocha-surface text-white rounded-br-md'
                          : 'bg-white/85 dark:bg-white/8 border border-[#6F4E37]/14 dark:border-white/12 text-[#2C1E15] dark:text-[#F4F1F8] rounded-bl-md'
                      }`}
                    >
                      {msg.text}
                    </div>

                    {/* Hotel Recommendation Cards */}
                    {msg.hotels && msg.hotels.length > 0 && (
                      <div className="w-full space-y-2.5">
                        {msg.hotels.map((hotel) => (
                          <div
                            key={hotel.id}
                            data-testid={`ai-hotel-card-${hotel.id}`}
                            className="rounded-2xl overflow-hidden bg-white/88 dark:bg-white/7 border border-[#6F4E37]/18 dark:border-white/14 shadow-sm"
                          >
                            <div className="flex gap-3 p-3">
                              <img
                                src={hotel.imageUrl || FALLBACK_CONCIERGE_IMG}
                                alt={hotel.name}
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.src = FALLBACK_CONCIERGE_IMG;
                                }}
                                className="h-22 w-22 rounded-xl object-cover shrink-0"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] flex items-center gap-1">
                                      <Building2 className="h-3 w-3 shrink-0" />
                                      <span className="truncate">{hotel.propertyCategory}</span>
                                    </p>
                                    <h4 className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                                      {hotel.name}
                                    </h4>
                                  </div>
                                  <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] shrink-0">
                                    <Star className="h-3 w-3 fill-current" />
                                    {hotel.rating.toFixed(1)}
                                  </span>
                                </div>
                                <p className="text-[10px] text-[var(--role-text-muted)] flex items-center gap-1 truncate">
                                  <MapPin className="h-3 w-3 shrink-0" />
                                  <span>
                                    {hotel.city}, {hotel.region}
                                    {hotel.startingPriceInr
                                      ? ` · From ${formatINR(hotel.startingPriceInr)}/night`
                                      : ''}
                                  </span>
                                </p>
                                <p className="text-[11px] text-[#2C1E15]/85 dark:text-[#F4F1F8]/85 leading-snug line-clamp-2">
                                  {hotel.explanation}
                                </p>
                                {hotel.associatedRestaurantNames.length > 0 && (
                                  <p className="text-[10px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0] truncate">
                                    Dining: {hotel.associatedRestaurantNames.join(', ')}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="grid grid-cols-2 border-t border-[#6F4E37]/12 dark:border-white/10 text-[11px] font-bold">
                              <button
                                type="button"
                                onClick={() => navigateAndCloseIfMobile(`/hotels/${hotel.id}`)}
                                className="py-2.5 bg-[#6F4E37]/10 dark:bg-[#6F4E37]/30 text-[#4A3323] dark:text-white hover:bg-[#6F4E37] hover:text-white transition cursor-pointer"
                              >
                                View Hotel
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  navigateAndCloseIfMobile(
                                    hotel.primaryRestaurantId
                                      ? `/restaurant/${hotel.primaryRestaurantId}`
                                      : `/hotels/${hotel.id}`
                                  )
                                }
                                className="py-2.5 border-l border-[#6F4E37]/12 dark:border-white/10 text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#E6E0F0]/60 dark:hover:bg-white/10 transition cursor-pointer"
                              >
                                Signature Dining
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Restaurant Recommendation Cards */}
                    {msg.restaurants && msg.restaurants.length > 0 && (
                      <div className="w-full space-y-2.5">
                        {msg.restaurants.map((rest) => (
                          <div
                            key={rest.id}
                            data-testid={`ai-restaurant-card-${rest.id}`}
                            className="rounded-2xl overflow-hidden bg-white/88 dark:bg-white/7 border border-[#6F4E37]/15 dark:border-white/12 shadow-sm"
                          >
                            <div className="flex gap-3 p-3">
                              <img
                                src={rest.imageUrl || FALLBACK_CONCIERGE_IMG}
                                alt={rest.name}
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.src = FALLBACK_CONCIERGE_IMG;
                                }}
                                className="h-20 w-20 rounded-xl object-cover shrink-0"
                              />
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-start justify-between gap-2">
                                  <h4 className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                                    {rest.name}
                                  </h4>
                                  <span className="inline-flex items-center gap-0.5 text-[11px] font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] shrink-0">
                                    <Star className="h-3 w-3 fill-current" />
                                    {rest.rating.toFixed(1)}
                                  </span>
                                </div>
                                <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0] truncate">
                                  {rest.cuisine} · {rest.neighborhood || rest.city}
                                </p>
                                <p className="text-[10px] text-[var(--role-text-muted)]">
                                  {rest.priceRangeLabel}
                                </p>
                                {rest.explanation && (
                                  <p className="text-[11px] text-[#2C1E15]/85 dark:text-[#F4F1F8]/85 leading-snug line-clamp-2">
                                    {rest.explanation}
                                  </p>
                                )}
                              </div>
                            </div>

                            {rest.suggestedTimes && rest.suggestedTimes.length > 0 && (
                              <div className="px-3 pb-2.5 flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--role-text-muted)] mr-0.5">
                                  <Clock className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0]" />
                                  Times:
                                </span>
                                {rest.suggestedTimes.map((slot) => (
                                  <button
                                    key={slot}
                                    type="button"
                                    onClick={() =>
                                      navigateAndCloseIfMobile(`/restaurant/${rest.id}#reserve`)
                                    }
                                    className="px-2 py-0.5 rounded-lg bg-[#E6E0F0]/75 dark:bg-white/10 hover:bg-[#6F4E37] hover:text-white text-[10px] font-bold text-[#4A3323] dark:text-[#E6E0F0] transition cursor-pointer"
                                  >
                                    {slot}
                                  </button>
                                ))}
                              </div>
                            )}

                            <div className="grid grid-cols-2 border-t border-[#6F4E37]/12 dark:border-white/10 text-[11px] font-bold">
                              <button
                                type="button"
                                onClick={() => navigateAndCloseIfMobile(`/restaurant/${rest.id}`)}
                                className="py-2.5 text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#E6E0F0]/60 dark:hover:bg-white/10 transition cursor-pointer"
                              >
                                View Restaurant
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  navigateAndCloseIfMobile(`/restaurant/${rest.id}#reserve`)
                                }
                                className="py-2.5 border-l border-[#6F4E37]/12 dark:border-white/10 bg-[#6F4E37]/10 dark:bg-[#6F4E37]/30 text-[#4A3323] dark:text-white hover:bg-[#6F4E37] hover:text-white transition cursor-pointer"
                              >
                                Reserve Table
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Food Recommendation Cards */}
                    {msg.dishes && msg.dishes.length > 0 && (
                      <div className="w-full space-y-2">
                        {msg.dishes.map((dish) => (
                          <div
                            key={dish.id}
                            data-testid={`ai-food-card-${dish.id}`}
                            className="p-3 rounded-2xl bg-white/85 dark:bg-white/7 border border-[#6F4E37]/15 dark:border-white/12 flex gap-3 items-center"
                          >
                            {dish.imageUrl && (
                              <img
                                src={dish.imageUrl}
                                alt={dish.name}
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.src = FALLBACK_CONCIERGE_IMG;
                                }}
                                className="h-16 w-16 rounded-xl object-cover shrink-0"
                              />
                            )}
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] leading-snug">
                                  {dish.name}
                                </h4>
                                <span className="text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums shrink-0">
                                  {formatINR(dish.priceInr)}
                                </span>
                              </div>
                              <p className="text-[11px] text-[var(--role-text-muted)] line-clamp-2">
                                {dish.description}
                              </p>
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                <span className="text-[10px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                                  {dish.dietary === 'veg'
                                    ? 'Vegetarian'
                                    : dish.dietary === 'vegan'
                                    ? 'Plant-Based'
                                    : 'Non-Vegetarian'}
                                  {dish.allergens.length > 0
                                    ? ` · Contains ${dish.allergens.join(', ')}`
                                    : ''}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigateAndCloseIfMobile(
                                      isDemoModeEnabled() ? '/menu/demo-table-01' : '/menu'
                                    )
                                  }
                                  className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                                >
                                  <span>Open Menu</span>
                                  <ArrowUpRight className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Available Tables Snapshot */}
                    {msg.availableTables && msg.availableTables.length > 0 && (
                      <div className="w-full rounded-2xl bg-white/85 dark:bg-white/7 border border-[#6F4E37]/15 dark:border-white/12 p-3 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                          <span className="inline-flex items-center gap-1.5">
                            <Utensils className="h-3.5 w-3.5" />
                            Open Floor Tables
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              const targetVenue = restaurants[0]?.id;
                              navigateAndCloseIfMobile(
                                targetVenue ? `/restaurant/${targetVenue}#reserve` : '/reservations'
                              );
                            }}
                            className="hover:underline cursor-pointer"
                          >
                            Open Floor Plan →
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {msg.availableTables.map((t) => (
                            <div
                              key={t.tableNumber}
                              className="p-2.5 rounded-xl bg-[#E6E0F0]/55 dark:bg-white/6 text-[11px]"
                            >
                              <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                                {t.tableNumber} · {t.capacity} seats
                              </p>
                              <p className="text-[10px] text-[var(--role-text-muted)] truncate">
                                {t.categoryLabel} · {t.section}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Live Order Tracking Cards */}
                    {msg.orders && msg.orders.length > 0 && (
                      <div className="w-full space-y-2">
                        {msg.orders.map((ord) => (
                          <div
                            key={ord.orderNumber}
                            data-testid={`ai-order-card-${ord.orderNumber}`}
                            className="p-3.5 rounded-2xl bg-white/85 dark:bg-white/7 border border-[#6F4E37]/18 space-y-1.5 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                                {ord.orderNumber}
                                {ord.kotNumber ? ` · ${ord.kotNumber}` : ''}
                              </span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#6F4E37] text-white">
                                {ord.statusLabel}
                              </span>
                            </div>
                            <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                              {ord.restaurantName} · Table {ord.tableNumber} · {ord.itemCount} items
                            </p>
                            <p className="text-[11px] text-[var(--role-text-muted)]">
                              {ord.latestMessage}
                            </p>
                            <div className="flex items-center justify-between pt-1">
                              <span className="font-extrabold tabular-nums">
                                {formatINR(ord.totalInr)}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  navigateAndCloseIfMobile(
                                    `/my-bookings?booking=${ord.reservationId}&track=1`
                                  )
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                              >
                                <span>Live Tracker</span>
                                <ArrowUpRight className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Customer Booking Summary Cards */}
                    {msg.bookings && msg.bookings.length > 0 && (
                      <div className="w-full space-y-2">
                        {msg.bookings.map((b) => (
                          <div
                            key={b.id}
                            className="p-3.5 rounded-2xl bg-white/85 dark:bg-white/7 border border-[#6F4E37]/18 space-y-1 text-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                                {b.bookingCode}
                              </span>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
                                {b.status}
                              </span>
                            </div>
                            <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                              {b.restaurantName}
                            </p>
                            <p className="text-[11px] text-[var(--role-text-muted)]">
                              Table {b.tableNumber} ({b.section}) · {b.partySize} guests · {b.date}{' '}
                              at {b.time}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                navigateAndCloseIfMobile(`/my-bookings?booking=${b.id}`)
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline pt-1 cursor-pointer"
                            >
                              <span>Open Booking Details</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Direct Action Links */}
                    {msg.actionLinks && msg.actionLinks.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {msg.actionLinks.map((act) => (
                          <button
                            key={act.to}
                            type="button"
                            onClick={() => navigateAndCloseIfMobile(act.to)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl crystal-mocha-surface text-white text-xs font-bold shadow-sm hover:opacity-95 cursor-pointer"
                          >
                            <span>{act.label}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Quick Follow-Up Suggestions */}
                    {msg.quickFollowUps && msg.quickFollowUps.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {msg.quickFollowUps.map((followUp) => (
                          <button
                            key={followUp}
                            type="button"
                            onClick={() => sendQuery(followUp)}
                            className="px-3 py-1.5 rounded-full bg-[#E6E0F0]/75 dark:bg-white/8 hover:bg-[#6F4E37] hover:text-white text-[11px] font-semibold text-[#4A3323] dark:text-[#E6E0F0] transition cursor-pointer"
                          >
                            {followUp}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}

              {/* Typing / Loading Indicator */}
              {isTyping && (
                <div
                  data-testid="restora-ai-typing"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/80 dark:bg-white/8 border border-[#6F4E37]/14 text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0]"
                >
                  <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                  <span>Curating hospitality matches...</span>
                </div>
              )}
            </div>

            {/* Composer Input */}
            <form
              onSubmit={handleSubmit}
              className="p-3.5 sm:p-4 border-t border-[#6F4E37]/14 dark:border-white/12 bg-white/65 dark:bg-[#1E1714]/80 shrink-0"
            >
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  data-testid="restora-ai-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask for hotels, rooftops, menus, or times..."
                  aria-label="Ask RESTORA AI Concierge"
                  className="flex-1 h-11 px-4 rounded-2xl bg-white/90 dark:bg-white/8 border border-[#6F4E37]/18 dark:border-white/14 text-xs sm:text-sm text-[#2C1E15] dark:text-[#F4F1F8] placeholder:text-[var(--role-text-muted)] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/40"
                />
                <button
                  type="button"
                  data-testid="restora-ai-voice"
                  onClick={handleVoicePrompt}
                  aria-label="Voice query for RESTORA AI"
                  title="Voice query (uses browser speech recognition or simulated demo prompt)"
                  className={`h-11 w-11 rounded-2xl border inline-flex items-center justify-center shrink-0 transition cursor-pointer ${
                    listening
                      ? 'bg-[#6F4E37] text-white border-[#6F4E37] animate-pulse'
                      : 'bg-white/90 dark:bg-white/8 border-[#6F4E37]/18 dark:border-white/14 text-[#6F4E37] dark:text-[#E6E0F0] hover:bg-[#E6E0F0]/70'
                  }`}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <button
                  type="submit"
                  data-testid="restora-ai-send"
                  disabled={!input.trim() || isTyping}
                  aria-label="Send message to RESTORA AI"
                  className="h-11 w-11 rounded-2xl crystal-mocha-surface text-white inline-flex items-center justify-center shrink-0 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[10px] text-center text-[var(--role-text-muted)] mt-2">
                Local Preview Concierge · Deterministic mock recommendations (not a live AI service).
              </p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
};
