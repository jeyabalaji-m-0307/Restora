import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Flag,
  Heart,
  MapPin,
  MessageSquarePlus,
  Star,
  ThumbsUp,
  UtensilsCrossed,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  LiquidGlassCard,
} from '../crystal';
import { isDemoModeEnabled } from '../../config/environment';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';
import { useToast } from '../ui';
import { formatINR } from '../../data/indianDemoData';

export const CustomerFavoritesPanel: React.FC = () => {
  const { toast } = useToast();
  const {
    hotels,
    restaurants,
    favoriteIds: favoriteRestaurantIds,
    favoriteHotelIds,
    toggleFavorite,
    toggleFavoriteHotel,
  } = useLiveCatalog();

  const savedHotels = useMemo(
    () => hotels.filter((h) => favoriteHotelIds.includes(h.id)),
    [favoriteHotelIds, hotels]
  );
  const otherHotels = useMemo(
    () => hotels.filter((h) => !favoriteHotelIds.includes(h.id)),
    [favoriteHotelIds, hotels]
  );

  const savedRestaurants = useMemo(
    () => restaurants.filter((r) => favoriteRestaurantIds.includes(r.id)),
    [favoriteRestaurantIds, restaurants]
  );
  const otherRestaurants = useMemo(
    () => restaurants.filter((r) => !favoriteRestaurantIds.includes(r.id)).slice(0, 3),
    [favoriteRestaurantIds, restaurants]
  );

  const handleToggleHotel = async (hotelId: string, hotelName: string) => {
    const next = await toggleFavoriteHotel(hotelId);
    const added = next.includes(hotelId);
    toast({
      title: added ? 'Saved to Favorite Hotels' : 'Removed from Favorite Hotels',
      description: hotelName,
      variant: 'info',
    });
  };

  const handleToggleRestaurant = async (restaurantId: string, restaurantName: string) => {
    const next = await toggleFavorite(restaurantId);
    const added = next.includes(restaurantId);
    toast({
      title: added ? 'Saved to Favorite Restaurants' : 'Removed from Favorite Restaurants',
      description: restaurantName,
      variant: 'info',
    });
  };

  return (
    <div className="space-y-6" data-testid="profile-favorites-panel">
      {/* Favorite Luxury Hotels */}
      <LiquidGlassCard className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
              <span>Favorite Luxury Hotels ({savedHotels.length})</span>
            </h3>
            <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
              Your saved RESTORA hospitality destinations and signature resort properties.
            </p>
          </div>
          <Link to="/explore">
            <CrystalSecondaryButton size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              Explore Destinations
            </CrystalSecondaryButton>
          </Link>
        </div>

        {savedHotels.length === 0 ? (
          <div className="rounded-2xl p-6 text-center bg-white/65 dark:bg-white/5 border border-[#6F4E37]/12 space-y-2">
            <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
              No favorite hotels saved yet
            </p>
            <p className="text-xs text-[var(--role-text-muted)]">
              Save any curated luxury property below for quick access to its restaurants and 3D venues.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedHotels.map((hotel) => (
              <div
                key={hotel.id}
                className="rounded-2xl overflow-hidden bg-white/80 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/12 flex flex-col"
              >
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={hotel.heroImage}
                    alt={hotel.name}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleToggleHotel(hotel.id, hotel.name)}
                    aria-label={`Remove ${hotel.name} from favorite hotels`}
                    className="absolute top-3 right-3 h-9 w-9 rounded-full bg-white/90 text-[#9E3A33] flex items-center justify-center shadow-md cursor-pointer"
                  >
                    <Heart className="h-4 w-4 fill-current" />
                  </button>
                  <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-[#1A130E]/75 backdrop-blur-md text-[10px] font-bold text-white">
                    {hotel.propertyCategory}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        {hotel.name}
                      </h4>
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        {hotel.guestScore}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--role-text-muted)] flex items-center gap-1 mt-0.5">
                      <MapPin className="h-3 w-3" />
                      <span>
                        {hotel.city} · {hotel.region}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10">
                    <span className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                      {hotel.startingPriceInr
                        ? `From ${formatINR(hotel.startingPriceInr)} / night`
                        : `${hotel.featuredRestaurantIds.length} Signature Venues`}
                    </span>
                    <Link
                      to={`/hotels/${hotel.id}`}
                      className="text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline inline-flex items-center gap-1"
                    >
                      <span>View Hotel</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {otherHotels.length > 0 && (
          <div className="pt-3 border-t border-[#6F4E37]/10 dark:border-white/10 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
              Quick-Save More Luxury Properties
            </p>
            <div className="flex flex-wrap gap-2">
              {otherHotels.map((hotel) => (
                <button
                  key={hotel.id}
                  type="button"
                  onClick={() => handleToggleHotel(hotel.id, hotel.name)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/15 dark:border-white/12 text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/45 cursor-pointer"
                >
                  <Heart className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                  <span>
                    {hotel.name} ({hotel.city})
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </LiquidGlassCard>

      {/* Favorite Restaurants */}
      <LiquidGlassCard className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-2">
              <UtensilsCrossed className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
              <span>Favorite Restaurants ({savedRestaurants.length})</span>
            </h3>
            <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
              Synced with your Saved Favorites list for instant booking and 3D seat selection.
            </p>
          </div>
          <Link to="/restaurants">
            <CrystalSecondaryButton size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
              Browse Restaurants
            </CrystalSecondaryButton>
          </Link>
        </div>

        {savedRestaurants.length === 0 ? (
          <div className="rounded-2xl p-6 text-center bg-white/65 dark:bg-white/5 border border-[#6F4E37]/12 text-xs text-[var(--role-text-muted)]">
            No favorite restaurants saved yet. Pick a venue below to save it here.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedRestaurants.map((rest) => (
              <div
                key={rest.id}
                className="rounded-2xl p-4 bg-white/80 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/12 flex items-center gap-4"
              >
                <img
                  src={rest.cover_image_url ?? ''}
                  alt={rest.name}
                  className="h-20 w-20 rounded-xl object-cover shrink-0 border border-[#6F4E37]/15"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                      {rest.name}
                    </h4>
                    <button
                      type="button"
                      onClick={() => handleToggleRestaurant(rest.id, rest.name)}
                      aria-label={`Remove ${rest.name} from favorites`}
                      className="text-[#9E3A33] cursor-pointer shrink-0"
                    >
                      <Heart className="h-4 w-4 fill-current" />
                    </button>
                  </div>
                  <p className="text-xs text-[var(--role-text-muted)] truncate">
                    {rest.cuisine} · {rest.city} · ★ {rest.rating_avg ?? 4.8}
                  </p>
                  <div className="flex items-center gap-3 pt-1">
                    <Link
                      to={`/restaurants/${rest.id}`}
                      className="text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                    >
                      Details
                    </Link>
                    <Link
                      to={`/restaurant/${rest.id}#reserve`}
                      className="text-xs font-extrabold text-[#2C1E15] dark:text-white hover:underline"
                    >
                      Reserve Table →
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {otherRestaurants.length > 0 && (
          <div className="pt-3 border-t border-[#6F4E37]/10 dark:border-white/10 flex flex-wrap gap-2">
            {otherRestaurants.map((rest) => (
              <button
                key={rest.id}
                type="button"
                onClick={() => handleToggleRestaurant(rest.id, rest.name)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/15 dark:border-white/12 text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/45 cursor-pointer"
              >
                <Heart className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                <span>Save {rest.name}</span>
              </button>
            ))}
          </div>
        )}
      </LiquidGlassCard>
    </div>
  );
};

export interface CustomerReviewHistoryPanelProps {
  customerId: string;
  customerName: string;
}

export const CustomerReviewHistoryPanel: React.FC<CustomerReviewHistoryPanelProps> = ({
  customerId,
  customerName,
}) => {
  const { verifiedReviews, submitVerifiedReview, toggleReviewHelpful, reportVerifiedReview } =
    useRestoraEcosystem();
  const { restaurants } = useLiveCatalog();
  const { bookings } = useOrderTracking();
  const { toast } = useToast();
  const demoAllowed = isDemoModeEnabled();

  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedRestId, setSelectedRestId] = useState(() => restaurants[0]?.id ?? '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const myReviews = useMemo(
    () =>
      verifiedReviews.filter(
        (r) =>
          r.customerId === customerId ||
          r.authorName.toLowerCase() === customerName.toLowerCase()
      ),
    [customerId, customerName, verifiedReviews]
  );

  const handleCreateReview = (e: React.FormEvent) => {
    e.preventDefault();
    const rest = restaurants.find((r) => r.id === selectedRestId) ?? restaurants[0];
    if (!rest || comment.trim().length < 10) {
      toast({
        title: 'Add a short reflection',
        description: 'Please enter at least 10 characters for your dining review.',
        variant: 'error',
      });
      return;
    }

    const matchingBooking = bookings.find(
      (b) => b.restaurantId === rest.id && b.status !== 'cancelled'
    );

    submitVerifiedReview({
      restaurantId: rest.id,
      restaurantName: rest.name,
      customerId,
      authorName: customerName,
      reservationId: matchingBooking?.id ?? '',
      bookingCode: matchingBooking?.bookingCode ?? 'DINER-REVIEW',
      rating,
      foodRating: rating,
      serviceRating: rating,
      ambienceRating: Math.max(4, rating),
      comment: comment.trim(),
      photos: rest.cover_image_url ? [rest.cover_image_url] : [],
    });

    toast({
      title: demoAllowed ? 'Verified Review Published (+150 pts)' : 'Review Published to Supabase',
      description: `Thank you for reviewing ${rest.name}!`,
      variant: 'success',
    });
    setComment('');
    setComposerOpen(false);
  };

  return (
    <div className="space-y-5" data-testid="profile-review-history-panel">
      <LiquidGlassCard className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-2">
              <Star className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
              <span>Your Dining Review History ({myReviews.length})</span>
            </h3>
            <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
              {demoAllowed
                ? 'Verified reviews from your completed RESTORA reservations. Each new review earns +150 demo points.'
                : 'Authentic reviews saved directly to your RESTORA account across partner venues.'}
            </p>
          </div>
          {composerOpen ? (
            <CrystalSecondaryButton
              size="sm"
              leftIcon={<MessageSquarePlus className="h-4 w-4" />}
              onClick={() => setComposerOpen(false)}
            >
              Cancel
            </CrystalSecondaryButton>
          ) : (
            <CrystalPrimaryButton
              size="sm"
              leftIcon={<MessageSquarePlus className="h-4 w-4" />}
              onClick={() => setComposerOpen(true)}
            >
              {demoAllowed ? 'Write Demo Review' : 'Write Dining Review'}
            </CrystalPrimaryButton>
          )}
        </div>

        {composerOpen && (
          <form
            onSubmit={handleCreateReview}
            className="rounded-2xl p-4 bg-white/80 dark:bg-white/6 border border-[#6F4E37]/18 dark:border-white/15 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] mb-1">
                  Restaurant
                </label>
                <select
                  value={selectedRestId || restaurants[0]?.id || ''}
                  onChange={(e) => setSelectedRestId(e.target.value)}
                  className="w-full rounded-xl px-3 py-2 text-xs font-semibold bg-white dark:bg-[#231B16] border border-[#6F4E37]/20 text-[#2C1E15] dark:text-[#F4F1F8]"
                >
                  {restaurants.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.city})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] mb-1">
                  Overall Rating
                </label>
                <div className="flex items-center gap-1.5 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className={`h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                        star <= rating
                          ? 'bg-[#6F4E37] text-white border-[#6F4E37]'
                          : 'bg-white/70 dark:bg-white/5 text-[var(--role-text-muted)] border-[#6F4E37]/15'
                      }`}
                    >
                      <Star className="h-4 w-4 fill-current" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your impression of the cuisine, ambience, and table hospitality..."
              className="w-full rounded-xl p-3 text-xs bg-white dark:bg-[#231B16] border border-[#6F4E37]/20 text-[#2C1E15] dark:text-[#F4F1F8]"
            />

            <div className="flex justify-end">
              <CrystalPrimaryButton type="submit" size="sm">
                {demoAllowed ? 'Publish Verified Review (+150 pts)' : 'Publish Verified Review'}
              </CrystalPrimaryButton>
            </div>
          </form>
        )}

        {myReviews.length === 0 ? (
          <div className="rounded-2xl p-6 text-center bg-white/65 dark:bg-white/5 border border-[#6F4E37]/12 text-xs text-[var(--role-text-muted)]">
            No reviews submitted yet. Click “{demoAllowed ? 'Write Demo Review' : 'Write Dining Review'}” to share your dining experience.
          </div>
        ) : (
          <div className="space-y-4">
            {myReviews.map((review) => (
              <div
                key={review.id}
                className="rounded-2xl p-5 bg-white/80 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/12 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/restaurants/${review.restaurantId}`}
                      className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] hover:text-[#6F4E37] dark:hover:text-[#E6E0F0]"
                    >
                      {review.restaurantName}
                    </Link>
                    <p className="text-[11px] text-[var(--role-text-muted)]">
                      {review.date} · {review.bookingCode}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#6F4E37]/12 dark:bg-white/10 text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    <span>{review.rating}.0</span>
                  </span>
                </div>

                <p className="text-xs text-[#2C1E15] dark:text-[#F4F1F8] leading-relaxed">
                  {review.comment}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--role-text-muted)]">
                  <span>
                    Food {review.foodRating}/5 · Service {review.serviceRating}/5 · Ambience{' '}
                    {review.ambienceRating}/5
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleReviewHelpful(review.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-white/8 border border-[#6F4E37]/14 font-bold text-[#4A3323] dark:text-[#E6E0F0] cursor-pointer"
                    >
                      <ThumbsUp className="h-3 w-3" />
                      <span>Helpful ({review.helpfulCount})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        reportVerifiedReview(review.id, 'Flagged from customer review history.');
                        toast({ title: 'Review flagged for moderation', variant: 'info' });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-white/8 border border-[#6F4E37]/14 font-bold text-[#9E3A33] dark:text-[#F4A6A0] cursor-pointer"
                    >
                      <Flag className="h-3 w-3" />
                      <span>Report</span>
                    </button>
                  </div>
                </div>

                {review.ownerReply && (
                  <div className="rounded-xl p-3 bg-[#E6E0F0]/55 dark:bg-white/8 border border-[#6F4E37]/12 text-xs">
                    <p className="font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
                      Host Response · {review.ownerReply.repliedAt}
                    </p>
                    <p className="text-[var(--role-text-muted)] mt-1">{review.ownerReply.text}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </LiquidGlassCard>
    </div>
  );
};
