import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Clock,
  Compass,
  Globe2,
  MapPin,
  Phone,
  RotateCcw,
  ShieldCheck,
  Star,
  Utensils,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  LiquidGlassSelect,
  LiquidGlassTabs,
} from '../crystal';
import { LUXURY_HOTELS } from '../../data/luxuryHotelsData';
import {
  GLOBAL_DESTINATION_COLLECTIONS,
  HOSPITALITY_GROUPS,
  INTERNATIONAL_LOCALE_PRESETS,
  type GlobalEntityType,
} from '../../data/globalHospitalityNetworkData';
import {
  buildUnifiedGlobalCatalog,
  DEFAULT_GLOBAL_CATALOG_FILTERS,
  filterGlobalHospitalityCatalog,
  formatInternationalAddress,
  formatInternationalPhone,
  formatMockCurrencyDisplay,
  formatPropertyLocalTime,
  INTERNATIONAL_DISPLAY_DISCLAIMER,
  type GlobalCatalogFilters,
} from '../../services/globalNetwork/globalNetworkRules';
import type { Restaurant } from '../../types';

interface GlobalNetworkDiscoverySectionProps {
  restaurants: Restaurant[];
  externalSearchQuery?: string;
}

const ENTITY_TYPE_LABELS: Record<Exclude<GlobalEntityType, 'hospitality_group'>, string> = {
  hotel: 'Luxury Hotel',
  resort: 'Destination Resort',
  restaurant: 'Signature Restaurant',
  independent_dining: 'Independent Dining',
  private_dining: 'Private Dining Space',
  event_venue: 'Event Venue',
};

export const GlobalNetworkDiscoverySection: React.FC<GlobalNetworkDiscoverySectionProps> = ({
  restaurants,
  externalSearchQuery = '',
}) => {
  const [filters, setFilters] = useState<GlobalCatalogFilters>(DEFAULT_GLOBAL_CATALOG_FILTERS);
  const [localePresetId, setLocalePresetId] = useState<string>(INTERNATIONAL_LOCALE_PRESETS[0].id);

  const activeLocalePreset = useMemo(
    () =>
      INTERNATIONAL_LOCALE_PRESETS.find((p) => p.id === localePresetId) ??
      INTERNATIONAL_LOCALE_PRESETS[0],
    [localePresetId]
  );

  const fullCatalog = useMemo(
    () => buildUnifiedGlobalCatalog(LUXURY_HOTELS, restaurants),
    [restaurants]
  );

  const effectiveFilters = useMemo<GlobalCatalogFilters>(
    () => ({
      ...filters,
      searchQuery: filters.searchQuery || externalSearchQuery,
    }),
    [filters, externalSearchQuery]
  );

  const filteredEntities = useMemo(
    () => filterGlobalHospitalityCatalog(fullCatalog, effectiveFilters),
    [fullCatalog, effectiveFilters]
  );

  const countries = useMemo(
    () => ['All Countries', ...Array.from(new Set(fullCatalog.map((e) => e.country))).sort()],
    [fullCatalog]
  );

  const cities = useMemo(() => {
    const scoped =
      filters.country === 'All Countries'
        ? fullCatalog
        : fullCatalog.filter((e) => e.country === filters.country);
    return ['All Cities', ...Array.from(new Set(scoped.map((e) => e.city))).sort()];
  }, [fullCatalog, filters.country]);

  const propertyCategories = useMemo(
    () => [
      'All Categories',
      ...Array.from(new Set(fullCatalog.map((e) => e.propertyCategory))).sort(),
    ],
    [fullCatalog]
  );

  const cuisines = useMemo(
    () => [
      'All Cuisines',
      ...Array.from(new Set(fullCatalog.flatMap((e) => e.cuisines))).sort(),
    ],
    [fullCatalog]
  );

  const experienceTypes = useMemo(
    () => [
      'All Experiences',
      ...Array.from(new Set(fullCatalog.flatMap((e) => e.experienceTypes))).sort(),
    ],
    [fullCatalog]
  );

  const amenities = useMemo(
    () => [
      'All Amenities',
      ...Array.from(new Set(fullCatalog.flatMap((e) => e.amenities))).sort(),
    ],
    [fullCatalog]
  );

  const hasActiveFilters = useMemo(() => {
    return (
      filters.entityType !== 'all' ||
      filters.country !== 'All Countries' ||
      filters.city !== 'All Cities' ||
      filters.collectionId !== 'all' ||
      filters.propertyCategory !== 'All Categories' ||
      filters.cuisine !== 'All Cuisines' ||
      filters.experienceType !== 'All Experiences' ||
      filters.priceBand !== 'all' ||
      filters.amenity !== 'All Amenities' ||
      filters.searchQuery.trim().length > 0
    );
  }, [filters]);

  const groupLookup = useMemo(
    () => Object.fromEntries(HOSPITALITY_GROUPS.map((g) => [g.id, g])),
    []
  );

  const updateFilter = <K extends keyof GlobalCatalogFilters>(
    key: K,
    value: GlobalCatalogFilters[K]
  ) => {
    setFilters((prev) => {
      if (key === 'country') {
        return { ...prev, country: value as string, city: 'All Cities' };
      }
      return { ...prev, [key]: value };
    });
  };

  return (
    <section
      className="space-y-7"
      data-testid="global-hospitality-network-section"
      aria-label="Global Hospitality Network Discovery"
    >
      {/* Editorial Section Heading + International Display Preferences */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <Globe2 className="h-3.5 w-3.5" />
            <span>RESTORA 5.0 · Global Hospitality Network (Demonstration Portfolio)</span>
          </p>
          <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
            Explore Global Destinations, Partner Groups &amp; Venues
          </h2>
          <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
            Discover connected hospitality groups, hotels, resorts, signature restaurants,
            independent dining counters, private dining salons, and architectural event venues
            across India, Japan, Italy, the UAE, and France.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link to="/partners">
            <CrystalSecondaryButton
              size="sm"
              leftIcon={<Building2 className="h-3.5 w-3.5" />}
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Partner Portfolios ({HOSPITALITY_GROUPS.length})
            </CrystalSecondaryButton>
          </Link>
        </div>
      </div>

      {/* International Display Architecture Bar (Honest Mock Formatting Preview) */}
      <GlassCard
        variant="lavender"
        className="p-4 sm:p-5 space-y-3"
        data-testid="international-preferences-panel"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5 space-y-1">
            <p className="text-xs font-extrabold text-[#4A3323] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Globe2 className="h-3.5 w-3.5" />
              <span>International Display Preferences (Mock Formatting Only)</span>
            </p>
            <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
              {INTERNATIONAL_DISPLAY_DISCLAIMER}
            </p>
          </div>

          <div className="lg:col-span-4">
            <LiquidGlassSelect
              ariaLabel="Select international locale and display preset"
              size="sm"
              value={localePresetId}
              onChange={setLocalePresetId}
              options={INTERNATIONAL_LOCALE_PRESETS.map((preset) => ({
                value: preset.id,
                label: preset.label,
                description: `${preset.defaultTimeZone} · ${preset.phoneExample}`,
              }))}
            />
          </div>

          <div className="lg:col-span-3 text-xs space-y-0.5 lg:text-right">
            <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
              {formatPropertyLocalTime(activeLocalePreset.defaultTimeZone, activeLocalePreset.locale)}
            </p>
            <p className="text-[11px] text-[var(--role-text-muted)]">
              Address style: <strong className="capitalize">{activeLocalePreset.addressStyle}</strong> ·
              Native currency codes preserved
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Destination Collections Strip */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
            Global Destination Collections
          </p>
          {filters.collectionId !== 'all' && (
            <button
              type="button"
              onClick={() => updateFilter('collectionId', 'all')}
              className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
            >
              Show All Collections
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {GLOBAL_DESTINATION_COLLECTIONS.map((col) => {
            const selected = filters.collectionId === col.id;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => updateFilter('collectionId', selected ? 'all' : col.id)}
                data-testid={`global-collection-${col.id}`}
                className={`group relative rounded-3xl overflow-hidden text-left min-h-[168px] flex items-end p-4 cursor-pointer transition-all border ${
                  selected
                    ? 'border-[#6F4E37] ring-2 ring-[#6F4E37]/40 shadow-[0_18px_40px_rgba(111,78,55,0.22)]'
                    : 'border-[#6F4E37]/14 dark:border-white/12 hover:border-[#6F4E37]/40'
                }`}
              >
                <img
                  src={col.heroImage}
                  alt={col.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#16100C]/92 via-[#16100C]/45 to-transparent" />
                <div className="relative z-10 text-white space-y-1">
                  <p className="text-[11px] font-semibold text-[#E6E0F0]">
                    {col.subtitle} {selected ? '· Active Filter' : ''}
                  </p>
                  <h3 className="text-sm font-extrabold leading-snug">{col.title}</h3>
                  <p className="text-[11px] text-white/80 line-clamp-2">{col.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Entity Type Switcher + Multi-Facet Global Filters */}
      <GlassCard variant="strong" className="p-4 sm:p-5 space-y-4">
        <div className="max-w-full overflow-x-auto pb-0.5">
          <LiquidGlassTabs
            layoutGroupId="global-network-entity-tabs"
            size="sm"
            activeId={filters.entityType}
            onChange={(id) => updateFilter('entityType', id as GlobalCatalogFilters['entityType'])}
            tabs={[
              { id: 'all', label: 'All Entities', count: fullCatalog.length },
              {
                id: 'hospitality_group',
                label: 'Hospitality Groups',
                count: HOSPITALITY_GROUPS.length,
              },
              {
                id: 'hotel',
                label: 'Hotels',
                count: fullCatalog.filter((e) => e.entityType === 'hotel').length,
              },
              {
                id: 'resort',
                label: 'Resorts',
                count: fullCatalog.filter((e) => e.entityType === 'resort').length,
              },
              {
                id: 'restaurant',
                label: 'Restaurants',
                count: fullCatalog.filter((e) => e.entityType === 'restaurant').length,
              },
              {
                id: 'independent_dining',
                label: 'Independent Venues',
                count: fullCatalog.filter((e) => e.entityType === 'independent_dining').length,
              },
              {
                id: 'private_dining',
                label: 'Private Dining',
                count: fullCatalog.filter((e) => e.entityType === 'private_dining').length,
              },
              {
                id: 'event_venue',
                label: 'Event Venues',
                count: fullCatalog.filter((e) => e.entityType === 'event_venue').length,
              },
            ]}
          />
        </div>

        {filters.entityType !== 'hospitality_group' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <LiquidGlassSelect
              label="Country"
              size="sm"
              value={filters.country}
              onChange={(val) => updateFilter('country', val)}
              options={countries.map((c) => ({ value: c, label: c }))}
            />
            <LiquidGlassSelect
              label="City"
              size="sm"
              value={filters.city}
              onChange={(val) => updateFilter('city', val)}
              options={cities.map((c) => ({ value: c, label: c }))}
            />
            <LiquidGlassSelect
              label="Property Category"
              size="sm"
              value={filters.propertyCategory}
              onChange={(val) => updateFilter('propertyCategory', val)}
              options={propertyCategories.map((c) => ({ value: c, label: c }))}
            />
            <LiquidGlassSelect
              label="Cuisine"
              size="sm"
              value={filters.cuisine}
              onChange={(val) => updateFilter('cuisine', val)}
              options={cuisines.map((c) => ({ value: c, label: c }))}
            />
            <LiquidGlassSelect
              label="Experience Type"
              size="sm"
              value={filters.experienceType}
              onChange={(val) => updateFilter('experienceType', val)}
              options={experienceTypes.map((e) => ({ value: e, label: e }))}
            />
            <LiquidGlassSelect
              label="Price Range (Where Supplied)"
              size="sm"
              value={filters.priceBand}
              onChange={(val) =>
                updateFilter('priceBand', val as GlobalCatalogFilters['priceBand'])
              }
              options={[
                { value: 'all', label: 'All Price Tiers' },
                { value: 'moderate', label: 'Moderate (Demo)' },
                { value: 'upscale', label: 'Upscale (Demo)' },
                { value: 'ultra', label: 'Ultra-Luxury (Demo)' },
                { value: 'on_inquiry', label: 'Price on Inquiry (Not Supplied)' },
              ]}
            />
            <LiquidGlassSelect
              label="Amenities"
              size="sm"
              value={filters.amenity}
              onChange={(val) => updateFilter('amenity', val)}
              options={amenities.map((a) => ({ value: a, label: a }))}
              searchable
              searchPlaceholder="Filter amenity..."
            />
            <div className="flex items-end">
              {hasActiveFilters ? (
                <CrystalSecondaryButton
                  size="sm"
                  className="w-full"
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  onClick={() => setFilters(DEFAULT_GLOBAL_CATALOG_FILTERS)}
                >
                  Reset Global Filters
                </CrystalSecondaryButton>
              ) : (
                <div className="w-full h-10 px-3 rounded-xl bg-[#E6E0F0]/45 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex items-center justify-between text-xs">
                  <span className="text-[var(--role-text-muted)]">Matching Venues</span>
                  <span className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                    {filteredEntities.length}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </GlassCard>

      {/* Hospitality Groups View */}
      {filters.entityType === 'hospitality_group' ? (
        <div
          className="grid grid-cols-1 md:grid-cols-2 gap-6"
          data-testid="global-hospitality-groups-grid"
        >
          {HOSPITALITY_GROUPS.map((group) => (
            <GlassCard key={group.id} variant="strong" className="overflow-hidden flex flex-col">
              <div className="relative h-52 overflow-hidden">
                <img
                  src={group.heroImage}
                  alt={group.name}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#16100C]/85 via-[#16100C]/25 to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 text-white">
                  <p className="text-[11px] font-semibold text-[#E6E0F0]">
                    Demonstration Hospitality Group · {group.status} · HQ: {group.headquartersCity},{' '}
                    {group.headquartersCountry}
                  </p>
                  <h3 className="text-xl font-extrabold mt-0.5">{group.name}</h3>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2.5 text-xs">
                  <p className="text-[var(--role-text-muted)] leading-relaxed">{group.overview}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[#4A3323] dark:text-[#E6E0F0] font-semibold">
                    <span>{group.propertyIds.length} Properties</span>
                    <span aria-hidden="true">·</span>
                    <span>{group.participatingRestaurantIds.length} Participating Restaurants</span>
                    <span aria-hidden="true">·</span>
                    <span>Countries: {group.operatingCountries.join(', ')}</span>
                  </div>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    Illustrative Membership Access: {group.eligibleMembershipTiers.join(' · ')}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#6F4E37]/10 dark:border-white/10 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-[var(--role-text-muted)] inline-flex items-center gap-1">
                    <Phone className="h-3 w-3" />
                    {formatInternationalPhone(group.conciergePhone)}
                  </span>
                  <Link to={`/partners/${group.id}`}>
                    <CrystalPrimaryButton size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                      View Partner Portfolio
                    </CrystalPrimaryButton>
                  </Link>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>
      ) : filteredEntities.length === 0 ? (
        <GlassCard variant="strong" className="p-10 text-center space-y-3">
          <Globe2 className="h-8 w-8 mx-auto text-[#6F4E37] dark:text-[#E6E0F0]" />
          <h3 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            No Global Properties Match These Filters
          </h3>
          <p className="text-xs text-[var(--role-text-muted)] max-w-md mx-auto">
            Try clearing a country, cuisine, or amenity filter to explore all demonstration hotels,
            resorts, independent dining venues, and event spaces.
          </p>
          <CrystalSecondaryButton
            size="sm"
            onClick={() => setFilters(DEFAULT_GLOBAL_CATALOG_FILTERS)}
          >
            Reset Global Filters
          </CrystalSecondaryButton>
        </GlassCard>
      ) : (
        <div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          data-testid="global-network-results-grid"
        >
          {filteredEntities.map((entity) => {
            const parentGroup = entity.hospitalityGroupId
              ? groupLookup[entity.hospitalityGroupId]
              : undefined;
            const formattedAddress = formatInternationalAddress(
              entity.addressComponents,
              activeLocalePreset.addressStyle
            );

            return (
              <GlassCard
                key={entity.id}
                variant="strong"
                className="overflow-hidden flex flex-col crystal-glass-hover"
                data-testid={`global-entity-card-${entity.id}`}
              >
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={entity.heroImage}
                    alt={entity.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#16100C]/88 via-[#16100C]/22 to-transparent" />
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px]">
                    <span className="px-2.5 py-1 rounded-xl bg-black/55 backdrop-blur-md text-white font-semibold">
                      {ENTITY_TYPE_LABELS[entity.entityType]}
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-[#E6E0F0]/92 text-[#2C1E15] font-bold">
                      {entity.demoStatus}
                    </span>
                  </div>
                  <div className="absolute bottom-3.5 left-4 right-4 text-white">
                    <p className="text-[11px] font-semibold text-[#E6E0F0]">
                      {entity.city}, {entity.country} · {entity.propertyCategory}
                    </p>
                    <h3 className="text-lg font-extrabold leading-snug mt-0.5">{entity.name}</h3>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        {entity.rating.toFixed(1)} ({entity.reviewCount})
                      </span>
                      <span className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                        {formatMockCurrencyDisplay(entity.nativePrice, activeLocalePreset.locale)}
                      </span>
                    </div>

                    <p className="text-[var(--role-text-muted)] leading-relaxed line-clamp-2">
                      {entity.tagline}
                    </p>

                    <div className="space-y-1 text-[11px] text-[var(--role-text-muted)] pt-1">
                      <p className="flex items-start gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{formattedAddress}</span>
                      </p>
                      <p className="flex items-center gap-1.5 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
                        <span>{formatPropertyLocalTime(entity.timeZone, activeLocalePreset.locale)}</span>
                      </p>
                      {entity.contactPhone && (
                        <p className="flex items-center gap-1.5 tabular-nums">
                          <Phone className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
                          <span>{formatInternationalPhone(entity.contactPhone)}</span>
                        </p>
                      )}
                    </div>

                    {parentGroup && (
                      <div className="pt-2 border-t border-[#6F4E37]/10 dark:border-white/10 flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[var(--role-text-muted)]">Partner Group</span>
                        <Link
                          to={`/partners/${parentGroup.id}`}
                          className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline truncate"
                        >
                          {parentGroup.name} →
                        </Link>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2">
                    <Link to={entity.route} className="flex-1">
                      <CrystalPrimaryButton
                        size="sm"
                        className="w-full"
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      >
                        {entity.entityType === 'restaurant' ? 'View Dining Room' : 'View Property'}
                      </CrystalPrimaryButton>
                    </Link>
                    <Link to={entity.reserveRoute}>
                      <CrystalSecondaryButton size="sm" leftIcon={<Utensils className="h-3.5 w-3.5" />}>
                        Reserve
                      </CrystalSecondaryButton>
                    </Link>
                    {entity.virtualDiningRoute && (
                      <Link to={entity.virtualDiningRoute} title="Enter Optional 3D Virtual Dining">
                        <CrystalSecondaryButton size="sm" leftIcon={<Compass className="h-3.5 w-3.5" />}>
                          3D
                        </CrystalSecondaryButton>
                      </Link>
                    )}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Clear Demonstration Portfolio Transparency Footer */}
      <div className="flex items-center gap-2 text-[11px] text-[var(--role-text-muted)] px-1">
        <ShieldCheck className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
        <span>
          All international properties, hospitality groups, local schedules, and rates displayed
          above are clearly labeled demonstration records built to showcase RESTORA 5.0’s global
          multi-property architecture.
        </span>
      </div>
    </section>
  );
};
