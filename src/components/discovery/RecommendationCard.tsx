import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Star, Utensils } from 'lucide-react';
import { CrystalPrimaryButton, GlassCard } from '../crystal';
import type { DiscoveryRecommendationItem } from '../../services/discovery/intelligentDiscoveryRules';

interface RecommendationCardProps {
  item: DiscoveryRecommendationItem;
  compact?: boolean;
}

export const RecommendationCard: React.FC<RecommendationCardProps> = ({
  item,
  compact = false,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <GlassCard
      variant="strong"
      interactive
      data-testid={`recommendation-card-${item.id}`}
      className="overflow-hidden flex flex-col justify-between group"
    >
      <div>
        <Link
          to={item.detailRoute}
          className={`block relative ${compact ? 'aspect-[16/9]' : 'aspect-[16/10]'} overflow-hidden bg-gradient-to-br from-[#2C1E15] via-[#4A3323] to-[#1A110C]`}
        >
          {!imgError && item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-[#E6E0F0]/80">
              {item.entityType === 'hotel' ? (
                <Building2 className="h-7 w-7" />
              ) : (
                <Utensils className="h-7 w-7" />
              )}
              <span className="text-xs font-semibold">{item.title}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#16100C]/85 via-[#16100C]/20 to-transparent" />
          <div className="absolute bottom-3 left-4 right-4 text-white flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#E6E0F0] truncate">
                {item.entityType === 'hotel' ? 'Luxury Hotel' : 'Signature Dining'} · {item.city}
              </p>
              <h3 className="text-base sm:text-lg font-extrabold leading-snug truncate">
                {item.title}
              </h3>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums shrink-0">
              <Star className="h-3.5 w-3.5 fill-[#E5C185] text-[#E5C185]" aria-hidden="true" />
              {item.rating.toFixed(1)}
            </span>
          </div>
        </Link>

        <div className="p-4 sm:p-5 space-y-2.5">
          <p className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
            {item.subtitle}
          </p>
          <p className="text-xs sm:text-sm text-[#2C1E15]/85 dark:text-[#F4F1F8]/88 leading-relaxed">
            {item.explanation}
          </p>
        </div>
      </div>

      <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-3 border-t border-[#6F4E37]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums truncate">
            {item.priceLabel}
          </p>
          {item.secondaryRoute && item.secondaryLabel && (
            <Link
              to={item.secondaryRoute}
              className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
            >
              {item.secondaryLabel}
            </Link>
          )}
        </div>

        <Link to={item.detailRoute}>
          <CrystalPrimaryButton size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
            {item.actionLabel}
          </CrystalPrimaryButton>
        </Link>
      </div>
    </GlassCard>
  );
};
