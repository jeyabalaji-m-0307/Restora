import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CalendarCheck, MapPin, Navigation, ShieldCheck, Star, Utensils } from 'lucide-react';
import { CrystalPrimaryButton, CrystalSecondaryButton, GlassCard } from '../crystal';
import { formatINR } from '../../data/indianDemoData';
import type { LuxuryHotelRecord } from '../../data/luxuryHotelsData';
import type { Restaurant } from '../../types';

interface LuxuryHotelCardProps {
  hotel: LuxuryHotelRecord;
  associatedRestaurants: Restaurant[];
  openVirtualSeats?: number;
}

export const LuxuryHotelCard: React.FC<LuxuryHotelCardProps> = ({
  hotel,
  associatedRestaurants,
  openVirtualSeats,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <GlassCard
      variant="strong"
      interactive
      data-testid={`luxury-hotel-card-${hotel.id}`}
      className="overflow-hidden flex flex-col justify-between group"
    >
      <div>
        <Link
          to={`/hotels/${hotel.id}`}
          className="block relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-[#2C1E15] via-[#4A3323] to-[#1A110C]"
        >
          {!imgError && hotel.heroImage ? (
            <img
              src={hotel.heroImage}
              alt={`${hotel.name} in ${hotel.city}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-[#E6E0F0]/80">
              <Building2 className="h-8 w-8" />
              <span className="text-xs font-semibold">{hotel.name}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#16100C]/90 via-[#16100C]/30 to-transparent" />

          <div className="absolute bottom-4 left-4 right-4 text-white space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs text-[#E6E0F0]">
              <span className="inline-flex items-center gap-1 font-semibold truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {hotel.city} · {hotel.region}
                </span>
              </span>
              {hotel.guestScore > 0 ? (
                <span className="inline-flex items-center gap-1 font-bold text-white shrink-0 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-[#E5C185] text-[#E5C185]" aria-hidden="true" />
                  {hotel.guestScore.toFixed(1)}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-bold text-[#E6E0F0] shrink-0">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Verified
                </span>
              )}
            </div>
            <h3 className="text-xl font-extrabold tracking-tight leading-snug">{hotel.name}</h3>
            <p className="text-xs text-[#E5E4E2]/90">
              {hotel.propertyCategory}
              {hotel.starRating > 0 ? ` · ${hotel.starRating}-Star` : ''}
              {hotel.priceRange ? ` · ${hotel.priceRange}` : ''}
            </p>
          </div>
        </Link>

        <div className="p-5 space-y-3.5">
          <p className="text-sm text-[var(--role-text-muted)] leading-relaxed line-clamp-2">
            {hotel.description}
          </p>

          {/* Clean unboxed amenities metadata */}
          <div className="space-y-1">
            <p className="text-[11px] font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0]">
              Signature Amenities
            </p>
            <p className="text-xs text-[#2C1E15]/85 dark:text-[#F4F1F8]/85 leading-relaxed">
              {hotel.amenities.slice(0, 4).join(' · ')}
            </p>
          </div>

          {/* Associated restaurants */}
          {associatedRestaurants.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10">
              <p className="text-[11px] font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0]">
                Associated Restaurants ({associatedRestaurants.length})
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                {associatedRestaurants.map((rest) => (
                  <Link
                    key={rest.id}
                    to={`/restaurant/${rest.id}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#2C1E15] dark:text-[#F4F1F8] hover:text-[#6F4E37] dark:hover:text-[#E6E0F0] hover:underline"
                  >
                    <Utensils className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" aria-hidden="true" />
                    <span>{rest.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="px-5 pb-5 pt-3.5 border-t border-[#6F4E37]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div>
          {hotel.startingPriceInr ? (
            <>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                Starting nightly rate (preview)
              </p>
              <p className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                {formatINR(hotel.startingPriceInr)}{' '}
                <span className="text-xs font-medium text-[var(--role-text-muted)]">/ night</span>
              </p>
            </>
          ) : (
            <>
              <p className="text-[11px] text-[var(--role-text-muted)]">{hotel.propertyCategory}</p>
              <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {hotel.highlights[0]?.value ?? 'Signature Hospitality'}
              </p>
            </>
          )}
          {typeof openVirtualSeats === 'number' && openVirtualSeats > 0 && (
            <p className="text-[11px] text-[#6F4E37] dark:text-[#E6E0F0] font-semibold tabular-nums mt-0.5">
              {openVirtualSeats} open seats in optional 3D preview
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/direction?selected=${encodeURIComponent(hotel.name)}`}>
            <CrystalSecondaryButton size="sm" leftIcon={<Navigation className="h-3.5 w-3.5" />}>
              Direction
            </CrystalSecondaryButton>
          </Link>
          {hotel.primaryVirtualRestaurantId && (
            <Link to={`/restaurant/${hotel.primaryVirtualRestaurantId}#reserve`}>
              <CrystalSecondaryButton size="sm" leftIcon={<CalendarCheck className="h-3.5 w-3.5" />}>
                Book a Table
              </CrystalSecondaryButton>
            </Link>
          )}
          <Link to={`/hotels/${hotel.slug || hotel.id}`}>
            <CrystalPrimaryButton size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              Explore
            </CrystalPrimaryButton>
          </Link>
        </div>
      </div>
    </GlassCard>
  );
};
