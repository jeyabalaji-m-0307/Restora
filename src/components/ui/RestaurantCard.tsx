import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { CalendarCheck, Clock, Heart, MapPin, Navigation, Star, UtensilsCrossed } from 'lucide-react';
import { TiltCard } from '../motion/MotionPrimitives';
import { isDemoModeEnabled } from '../../config/environment';
import { useAuth } from '../../hooks/useAuth';
import { formatTime12Hour, isRestaurantOpenNow } from '../../lib/reservationRules';
import { livePlatformService } from '../../services/livePlatformService';
import type { PriceTier, Restaurant } from '../../types';

const DEMO_FAVORITES_KEY = 'restora_demo_favorites_v1';

function readDemoFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DEMO_FAVORITES_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export interface RestaurantCardProps {
  restaurant: Restaurant;
  isFavorite?: boolean;
  onToggleFavorite?: (restaurantId: string) => void;
}

function formatPriceTier(tier: PriceTier): string {
  return '₹'.repeat(Math.min(Math.max(tier, 1), 4));
}

export const RestaurantCard: React.FC<RestaurantCardProps> = ({
  restaurant,
  isFavorite: controlledFav,
  onToggleFavorite,
}) => {
  const { profile } = useAuth();
  const demoAllowed = isDemoModeEnabled();
  const [imageFailed, setImageFailed] = useState(false);
  const [localFav, setLocalFav] = useState<boolean>(() =>
    demoAllowed ? readDemoFavorites().includes(restaurant.id) : false
  );

  useEffect(() => {
    if (controlledFav !== undefined) return;
    if (demoAllowed) {
      setLocalFav(readDemoFavorites().includes(restaurant.id));
      return;
    }
    if (!profile?.id) {
      setLocalFav(false);
      return;
    }
    let active = true;
    void livePlatformService.fetchSavedRestaurantIds(profile.id).then((ids) => {
      if (active) setLocalFav(ids.includes(restaurant.id));
    });
    return () => {
      active = false;
    };
  }, [controlledFav, demoAllowed, profile?.id, restaurant.id]);

  const fav = controlledFav ?? localFav;
  const todayDow = new Date().getDay();
  const todayHours = restaurant.operating_hours?.find((h) => h.day_of_week === todayDow);
  const openNow = isRestaurantOpenNow(restaurant.operating_hours);

  const hoursLabel = todayHours
    ? todayHours.is_closed
      ? 'Closed today'
      : `${formatTime12Hour(todayHours.open_time)} – ${formatTime12Hour(todayHours.close_time)}`
    : '12:00 PM – 11:30 PM';

  const handleHeartClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleFavorite) {
      onToggleFavorite(restaurant.id);
      return;
    }
    if (demoAllowed) {
      const current = readDemoFavorites();
      const next = current.includes(restaurant.id)
        ? current.filter((id) => id !== restaurant.id)
        : [...current, restaurant.id];
      try {
        window.localStorage.setItem(DEMO_FAVORITES_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      setLocalFav(next.includes(restaurant.id));
      return;
    }
    if (profile?.id) {
      const nextSaved = !localFav;
      setLocalFav(nextSaved);
      await livePlatformService.toggleSavedRestaurant(profile.id, restaurant.id, nextSaved);
    }
  };

  return (
    <TiltCard maxTiltDeg={4} className="rounded-3xl h-full">
      <article className="group h-full crystal-glass crystal-glass-hover rounded-3xl overflow-hidden flex flex-col">
        {/* Image Frame */}
        <div className="relative aspect-[4/3] w-full bg-[#E5E4E2] dark:bg-[#2A201B] overflow-hidden">
          <Link
            to={`/restaurant/${restaurant.id}`}
            className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]"
          >
            {restaurant.cover_image_url && !imageFailed ? (
              <img
                src={restaurant.cover_image_url}
                alt={`${restaurant.name} — ${restaurant.cuisine}`}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
              />
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#6F4E37] to-[#3B281B] text-[#F4F1F8] p-4 text-center">
                <UtensilsCrossed className="h-8 w-8 mb-2" aria-hidden="true" />
                <span className="text-xs font-semibold">{restaurant.cuisine}</span>
              </div>
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#241811]/70 via-[#241811]/20 to-transparent" />
          </Link>

          {restaurant.special_offer_label && (
            <div className="pointer-events-none absolute top-3 left-3 bg-[#2C1E15]/80 text-[#F7F6F4] border border-white/25 text-[11px] font-semibold px-3 py-1 rounded-xl backdrop-blur-md max-w-[75%] truncate">
              {restaurant.special_offer_label}
            </div>
          )}

          {/* Favorite Heart */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.82 }}
            animate={fav ? { scale: [1, 1.22, 1] } : { scale: 1 }}
            transition={{ duration: 0.25 }}
            onClick={handleHeartClick}
            aria-label={
              fav ? `Remove ${restaurant.name} from favorites` : `Save ${restaurant.name} to favorites`
            }
            aria-pressed={fav}
            className="absolute top-3 right-3 h-9 w-9 rounded-2xl bg-[#2C1E15]/55 hover:bg-[#6F4E37] backdrop-blur-md border border-white/30 inline-flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <Heart
              className={`h-4 w-4 transition-colors ${
                fav ? 'fill-[#E6E0F0] text-[#E6E0F0]' : 'text-white'
              }`}
            />
          </motion.button>

          {/* Rating chip at image corner */}
          {restaurant.rating_avg !== null && (
            <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/88 dark:bg-[#241A15]/90 backdrop-blur-md border border-white/60 dark:border-white/15 text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums shadow-sm">
              <Star className="h-3.5 w-3.5 fill-[#6F4E37] text-[#6F4E37] dark:fill-[#E6E0F0] dark:text-[#E6E0F0]" />
              <span>{Number(restaurant.rating_avg).toFixed(1)}</span>
              <span className="font-normal text-[11px] text-[var(--role-text-muted)]">
                ({restaurant.review_count})
              </span>
            </div>
          )}
        </div>

        {/* Details */}
        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <Link
                to={`/restaurant/${restaurant.id}`}
                className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] group-hover:text-[#6F4E37] dark:group-hover:text-[#E6E0F0] transition-colors truncate"
              >
                {restaurant.name}
              </Link>
              <span className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums shrink-0">
                {formatPriceTier(restaurant.price_tier)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-[var(--role-text-muted)] truncate">
              <span className="font-semibold text-[#4A3323] dark:text-[#E5E4E2]">
                {restaurant.cuisine}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{restaurant.neighborhood || restaurant.city}</span>
            </div>

            {restaurant.address && (
              <p className="flex items-center gap-1.5 text-xs text-[var(--role-text-muted)] truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6F4E37] dark:text-[#E6E0F0]" />
                <span className="truncate">{restaurant.address}</span>
              </p>
            )}

            <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="inline-flex items-center gap-1 text-[var(--role-text-muted)]">
                <Clock className="h-3.5 w-3.5 shrink-0 text-[#6F4E37] dark:text-[#E6E0F0]" />
                <span>{hoursLabel}</span>
                {openNow && (
                  <span className="font-bold text-[#6F4E37] dark:text-[#E6E0F0]">· Open</span>
                )}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                <CalendarCheck className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {restaurant.is_accepting_reservations ? 'Tables available' : 'Walk-ins only'}
                </span>
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="pt-3.5 border-t border-[#6F4E37]/12 dark:border-white/10 grid grid-cols-[1fr_1fr_auto] gap-2">
            <Link
              to={`/restaurant/${restaurant.id}#reserve`}
              className="crystal-mocha-surface btn-shine h-10 px-3 rounded-2xl text-xs font-semibold text-[#F7F6F4] inline-flex items-center justify-center whitespace-nowrap transition-all hover:brightness-110"
            >
              Reserve Table
            </Link>
            <Link
              to={`/restaurant/${restaurant.id}`}
              className="bg-[#E6E0F0]/75 dark:bg-[#2E2635]/80 hover:bg-[#E6E0F0] dark:hover:bg-[#3A3044] border border-[#6F4E37]/18 dark:border-white/15 h-10 px-3 rounded-2xl text-xs font-semibold text-[#4A3323] dark:text-[#F4F1F8] inline-flex items-center justify-center whitespace-nowrap transition-colors"
            >
              View Details
            </Link>
            <Link
              to={`/direction?selected=${encodeURIComponent(restaurant.name)}`}
              aria-label={`Get Directions to ${restaurant.name}`}
              title={`Direction to ${restaurant.name}`}
              className="bg-white/80 dark:bg-white/10 hover:bg-[#E6E0F0] border border-[#6F4E37]/18 dark:border-white/15 h-10 px-3 rounded-2xl text-xs font-semibold text-[#4A3323] dark:text-[#F4F1F8] inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors"
            >
              <Navigation className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </article>
    </TiltCard>
  );
};
