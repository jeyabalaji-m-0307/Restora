import React, { useState } from 'react';
import { Check, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  LiquidGlassSelect,
  LiquidGlassTabs,
} from '../crystal';
import { useToast } from '../ui';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import {
  TASTE_CUISINE_OPTIONS,
  TASTE_DESTINATION_OPTIONS,
  TASTE_DIETARY_OPTIONS,
  TASTE_OCCASION_OPTIONS,
} from '../../services/discovery/intelligentDiscoveryRules';
import type {
  AmbiencePreference,
  DietaryTag,
  SeatingPreference,
} from '../../services/restora3/restora3Rules';

interface CustomerTasteProfileCardProps {
  defaultExpanded?: boolean;
  compactHeader?: boolean;
}

export const CustomerTasteProfileCard: React.FC<CustomerTasteProfileCardProps> = ({
  defaultExpanded = false,
  compactHeader = false,
}) => {
  const { toast } = useToast();
  const { tasteProfile, updateTasteProfile, resetTasteProfile } = useRestora3Ecosystem();
  const [isEditing, setIsEditing] = useState(defaultExpanded);

  const activeDestinations =
    tasteProfile.preferredDestinations && tasteProfile.preferredDestinations.length > 0
      ? tasteProfile.preferredDestinations
      : tasteProfile.preferredCity && tasteProfile.preferredCity !== 'All Cities'
      ? [tasteProfile.preferredCity]
      : [];

  const activeOccasions = tasteProfile.diningOccasions ?? [];
  const seatingPreference: SeatingPreference = tasteProfile.seatingPreference ?? 'any';

  const toggleCuisine = (cuisine: string) => {
    const exists = tasteProfile.favoriteCuisines.includes(cuisine);
    const next = exists
      ? tasteProfile.favoriteCuisines.filter((c) => c !== cuisine)
      : [...tasteProfile.favoriteCuisines, cuisine];
    updateTasteProfile({ favoriteCuisines: next });
  };

  const toggleDietary = (tag: DietaryTag) => {
    const exists = tasteProfile.dietaryTags.includes(tag);
    const next = exists
      ? tasteProfile.dietaryTags.filter((t) => t !== tag)
      : [...tasteProfile.dietaryTags, tag];
    updateTasteProfile({ dietaryTags: next });
  };

  const toggleOccasion = (occ: string) => {
    const exists = activeOccasions.includes(occ);
    const next = exists
      ? activeOccasions.filter((o) => o !== occ)
      : [...activeOccasions, occ];
    updateTasteProfile({ diningOccasions: next });
  };

  const toggleDestination = (city: string) => {
    const exists = activeDestinations.includes(city);
    const next = exists
      ? activeDestinations.filter((c) => c !== city)
      : [...activeDestinations, city];
    updateTasteProfile({
      preferredDestinations: next,
      preferredCity: next[0] ?? 'All Cities',
    });
  };

  const handleReset = () => {
    resetTasteProfile();
    toast({
      title: 'Taste Profile Reset',
      description: 'Default dining preferences restored and recommendations refreshed.',
      variant: 'info',
    });
  };

  const summaryParts = [
    tasteProfile.favoriteCuisines.length > 0
      ? tasteProfile.favoriteCuisines.slice(0, 2).join(', ')
      : 'All Cuisines',
    `${tasteProfile.ambience[0].toUpperCase()}${tasteProfile.ambience.slice(1)} atmosphere`,
    seatingPreference === 'any'
      ? 'Indoor or outdoor'
      : `${seatingPreference[0].toUpperCase()}${seatingPreference.slice(1)} seating`,
    `Up to ${'₹'.repeat(tasteProfile.maxPriceTier)}`,
    activeDestinations.length > 0 ? activeDestinations.slice(0, 2).join(', ') : 'All Destinations',
  ];

  return (
    <GlassCard
      variant="lavender"
      data-testid="customer-taste-profile-card"
      className={compactHeader ? 'p-4 sm:p-5 space-y-4' : 'p-5 sm:p-6 space-y-5'}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Voluntary Taste Profile · Local Preview Personalization</span>
          </p>
          <h3 className="text-lg sm:text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Tailor RESTORA Recommendations to Your Dining Style
          </h3>
          <p
            data-testid="taste-profile-summary"
            className="text-xs text-[var(--role-text-muted)] leading-relaxed"
          >
            {summaryParts.join(' · ')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <CrystalSecondaryButton
            size="sm"
            data-testid="taste-profile-reset-btn"
            onClick={handleReset}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            Reset Preferences
          </CrystalSecondaryButton>
          <CrystalPrimaryButton
            size="sm"
            data-testid="taste-profile-toggle-btn"
            onClick={() => setIsEditing((prev) => !prev)}
            leftIcon={<SlidersHorizontal className="h-3.5 w-3.5" />}
          >
            {isEditing ? 'Done Editing' : 'Edit Preferences'}
          </CrystalPrimaryButton>
        </div>
      </div>

      {isEditing && (
        <div
          data-testid="taste-profile-editor"
          className="pt-4 border-t border-[#6F4E37]/14 dark:border-white/12 space-y-5"
        >
          {/* Row 1: Favorite Cuisines & Dietary */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
                Favorite Cuisines
              </p>
              <div className="flex flex-wrap gap-2">
                {TASTE_CUISINE_OPTIONS.map((cuisine) => {
                  const active = tasteProfile.favoriteCuisines.includes(cuisine);
                  return (
                    <button
                      key={cuisine}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleCuisine(cuisine)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'crystal-mocha-surface text-white shadow-sm'
                          : 'bg-white/80 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0] hover:bg-white'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" aria-hidden="true" />}
                      <span>{cuisine}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
                Dietary Preferences
              </p>
              <div className="flex flex-wrap gap-2">
                {TASTE_DIETARY_OPTIONS.map((diet) => {
                  const active = tasteProfile.dietaryTags.includes(diet.id);
                  return (
                    <button
                      key={diet.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDietary(diet.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'crystal-mocha-surface text-white shadow-sm'
                          : 'bg-white/80 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0] hover:bg-white'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" aria-hidden="true" />}
                      <span>{diet.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 2: Atmosphere, Price Range, Indoor/Outdoor Seating */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <LiquidGlassSelect
              label="Preferred Dining Atmosphere"
              value={tasteProfile.ambience}
              onChange={(val) => updateTasteProfile({ ambience: val as AmbiencePreference })}
              options={[
                { value: 'heritage', label: 'Heritage Palace' },
                { value: 'coastal', label: 'Coastal Waterfront' },
                { value: 'rooftop', label: 'Rooftop & Skyline' },
                { value: 'intimate', label: 'Intimate & Candlelit' },
                { value: 'family', label: 'Family & Social' },
              ]}
            />

            <LiquidGlassSelect
              label="Preferred Price Range"
              value={String(tasteProfile.maxPriceTier)}
              onChange={(val) =>
                updateTasteProfile({ maxPriceTier: Number(val) as 1 | 2 | 3 | 4 })
              }
              options={[
                { value: '2', label: '₹₹ · Smart Casual' },
                { value: '3', label: '₹₹₹ · Fine Dining' },
                { value: '4', label: '₹₹₹₹ · Ultra-Luxury' },
              ]}
            />

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0]">
                Indoor / Outdoor Seating
              </span>
              <LiquidGlassTabs
                layoutGroupId="taste-seating-pref-tabs"
                size="sm"
                activeId={seatingPreference}
                onChange={(val) =>
                  updateTasteProfile({ seatingPreference: val as SeatingPreference })
                }
                tabs={[
                  { id: 'any', label: 'Either' },
                  { id: 'indoor', label: 'Indoor' },
                  { id: 'outdoor', label: 'Outdoor' },
                ]}
              />
            </div>
          </div>

          {/* Row 3: Dining Occasions & Preferred Destinations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
                Dining Occasions
              </p>
              <div className="flex flex-wrap gap-2">
                {TASTE_OCCASION_OPTIONS.map((occ) => {
                  const active = activeOccasions.includes(occ);
                  return (
                    <button
                      key={occ}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleOccasion(occ)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'crystal-mocha-surface text-white shadow-sm'
                          : 'bg-white/80 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0] hover:bg-white'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" aria-hidden="true" />}
                      <span>{occ}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
                Preferred Destinations
              </p>
              <div className="flex flex-wrap gap-2">
                {TASTE_DESTINATION_OPTIONS.map((dest) => {
                  const active = activeDestinations.includes(dest);
                  return (
                    <button
                      key={dest}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDestination(dest)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        active
                          ? 'crystal-mocha-surface text-white shadow-sm'
                          : 'bg-white/80 dark:bg-white/8 text-[#4A3323] dark:text-[#E6E0F0] hover:bg-white'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" aria-hidden="true" />}
                      <span>{dest}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </GlassCard>
  );
};
