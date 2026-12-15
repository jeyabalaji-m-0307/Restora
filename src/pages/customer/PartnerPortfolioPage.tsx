import React, { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  Globe2,
  Mail,
  MapPin,
  Phone,
  ShieldAlert,
  Sparkles,
  Star,
  Utensils,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  LiquidGlassTabs,
} from '../../components/crystal';
import { HOSPITALITY_GROUPS } from '../../data/globalHospitalityNetworkData';
import { LUXURY_HOTELS } from '../../data/luxuryHotelsData';
import {
  buildPartnerGroupPortfolio,
  formatInternationalPhone,
  formatMockCurrencyDisplay,
  formatPropertyLocalTime,
} from '../../services/globalNetwork/globalNetworkRules';
import { mockPlatformService } from '../../services/mockPlatformService';

export const PartnerPortfolioPage: React.FC = () => {
  const { groupId } = useParams<{ groupId?: string }>();
  const navigate = useNavigate();

  const restaurants = useMemo(() => mockPlatformService.getApprovedRestaurants(), []);

  const portfolio = useMemo(
    () => buildPartnerGroupPortfolio(groupId, LUXURY_HOTELS, restaurants, HOSPITALITY_GROUPS),
    [groupId, restaurants]
  );

  const { group } = portfolio;

  return (
    <div
      className="pt-24 pb-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10"
      data-testid="partner-portfolio-page"
    >
      {/* Top Breadcrumb + Honesty Disclaimer */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/explore?tab=global"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Global Hospitality Network
          </Link>
          <span className="text-xs font-semibold text-[var(--role-text-muted)]">
            RESTORA 5.0 · Demonstration Partner Showcase
          </span>
        </div>

        <GlassCard
          variant="lavender"
          className="p-4 flex items-start gap-3 text-xs border border-[#6F4E37]/20 dark:border-white/14"
          data-testid="partner-honesty-disclaimer"
        >
          <ShieldAlert className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
          <p className="text-[#2C1E15] dark:text-[#F4F1F8] leading-relaxed">
            <strong className="font-extrabold">Illustrative Demo Portfolio:</strong>{' '}
            {portfolio.disclaimer}
          </p>
        </GlassCard>
      </div>

      {/* Hospitality Group Switcher */}
      <div className="max-w-full overflow-x-auto pb-0.5">
        <LiquidGlassTabs
          layoutGroupId="partner-group-switcher"
          size="sm"
          activeId={group.id}
          onChange={(nextId) => navigate(`/partners/${nextId}`)}
          tabs={HOSPITALITY_GROUPS.map((g) => ({
            id: g.id,
            label: g.name,
            count: g.propertyIds.length,
          }))}
        />
      </div>

      {/* Partner Group Architectural Hero */}
      <section className="relative rounded-[2rem] overflow-hidden min-h-[360px] flex items-end shadow-[0_24px_60px_rgba(44,30,21,0.2)]">
        <img
          src={group.heroImage}
          alt={group.name}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#16100C]/92 via-[#16100C]/48 to-transparent" />
        <div className="relative z-10 w-full p-6 sm:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6 text-white">
          <div className="max-w-3xl space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-widest text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Globe2 className="h-3.5 w-3.5" />
              <span>
                Hospitality Group Profile · {group.status} · Est. {group.foundedYear} (Demo)
              </span>
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight">{group.name}</h1>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed">{group.overview}</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-white/90">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                HQ: {group.headquartersCity}, {group.headquartersCountry}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                {formatPropertyLocalTime(group.timeZone)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Phone className="h-3.5 w-3.5" />
                {formatInternationalPhone(group.conciergePhone)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" />
                {group.contactEmail}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link to="/reservations">
              <CrystalPrimaryButton size="md" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Reserve With Partner
              </CrystalPrimaryButton>
            </Link>
          </div>
        </div>
      </section>

      {/* Partner Property Portfolio */}
      <section className="space-y-5" data-testid="partner-properties-section">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              Partner Property Portfolio
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Hotels, Resorts &amp; Architectural Venues ({portfolio.properties.length})
            </h2>
          </div>
          <p className="text-xs text-[var(--role-text-muted)]">
            Operating regions: {group.operatingCountries.join(' · ')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {portfolio.properties.map((prop) => {
            const nativePrice =
              prop.startingPriceNative ??
              (prop.startingPriceInr
                ? {
                    amount: prop.startingPriceInr,
                    currency: prop.currencyCode ?? 'INR',
                    unitLabel: 'per night (preview)',
                  }
                : undefined);

            return (
              <GlassCard key={prop.id} variant="strong" className="overflow-hidden flex flex-col">
                <div className="relative h-56 overflow-hidden">
                  <img
                    src={prop.heroImage}
                    alt={prop.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#16100C]/85 via-[#16100C]/20 to-transparent" />
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-xl bg-[#E6E0F0]/92 text-[#2C1E15] text-[11px] font-bold">
                    {prop.demoStatus ?? group.status}
                  </div>
                  <div className="absolute bottom-4 left-5 right-5 text-white">
                    <p className="text-xs text-[#E6E0F0] font-semibold">
                      {prop.city}, {prop.country ?? 'India'} · {prop.propertyCategory}
                    </p>
                    <h3 className="text-xl font-extrabold mt-0.5">{prop.name}</h3>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2 text-xs">
                    <p className="text-[var(--role-text-muted)] leading-relaxed">{prop.tagline}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1 font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        {prop.guestScore.toFixed(1)} ({prop.reviewCount} demo reviews)
                      </span>
                      <span className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                        {formatMockCurrencyDisplay(nativePrice)}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <Link to={`/hotels/${prop.id}`}>
                      <CrystalPrimaryButton size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                        View Property Details
                      </CrystalPrimaryButton>
                    </Link>
                    <Link to={`/virtual-dining/${prop.primaryVirtualRestaurantId}`}>
                      <CrystalSecondaryButton size="sm" leftIcon={<Compass className="h-3.5 w-3.5" />}>
                        3D Dining Preview
                      </CrystalSecondaryButton>
                    </Link>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* Participating Restaurants + Demo Membership Eligibility */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard variant="strong" className="lg:col-span-7 p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Utensils className="h-3.5 w-3.5" />
              <span>Participating Restaurants</span>
            </p>
            <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Signature Dining Rooms Across This Group
            </h2>
          </div>

          <div className="space-y-3">
            {portfolio.participatingRestaurants.map((rest) => (
              <div
                key={rest.id}
                className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {rest.name}
                  </h3>
                  <p className="text-xs text-[var(--role-text-muted)]">
                    {rest.cuisine} · {rest.city} · {Number(rest.rating_avg ?? 4.8).toFixed(1)}★
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link to={`/restaurant/${rest.id}`}>
                    <CrystalSecondaryButton size="sm">View Menu</CrystalSecondaryButton>
                  </Link>
                  <Link to={`/restaurant/${rest.id}#reserve`}>
                    <CrystalPrimaryButton size="sm">Reserve</CrystalPrimaryButton>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        <GlassCard
          variant="lavender"
          className="lg:col-span-5 p-6 space-y-4"
          data-testid="partner-membership-eligibility"
        >
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5" />
              <span>Demo Membership Eligibility</span>
            </p>
            <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              RESTORA Tiers Honored (Illustrative)
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {group.eligibleMembershipTiers.map((tier) => (
              <span
                key={tier}
                className="px-3 py-1.5 rounded-xl bg-white/85 dark:bg-white/10 border border-[#6F4E37]/18 dark:border-white/14 text-xs font-extrabold text-[#4A3323] dark:text-[#E6E0F0]"
              >
                {tier}
              </span>
            ))}
          </div>

          <div className="space-y-2.5 pt-2">
            {group.demoBenefitsSummary.map((benefit) => (
              <div
                key={benefit}
                className="flex items-start gap-2 text-xs text-[#2C1E15] dark:text-[#F4F1F8]"
              >
                <CheckCircle2 className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{benefit}</span>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[var(--role-text-muted)] pt-2 border-t border-[#6F4E37]/12 dark:border-white/10">
            Membership perks are illustrative demonstration previews until commercial partner
            agreements are configured.
          </p>
        </GlassCard>
      </section>

      {/* Available Experiences */}
      {portfolio.availableExperiences.length > 0 && (
        <section className="space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Available Experiences</span>
            </p>
            <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Curated Culinary &amp; Hosting Programs
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {portfolio.availableExperiences.map((exp) => (
              <GlassCard key={exp.id} variant="strong" className="p-5 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {exp.propertyName} · {exp.city}, {exp.country}
                  </p>
                  <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {exp.title}
                  </h3>
                  <p className="text-xs text-[var(--role-text-muted)]">{exp.timing}</p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#6F4E37]/10 dark:border-white/10 text-xs">
                  <span className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                    {formatMockCurrencyDisplay(exp.nativePrice)}
                  </span>
                  <Link to={exp.reserveRoute}>
                    <CrystalSecondaryButton size="sm">Reserve</CrystalSecondaryButton>
                  </Link>
                </div>
              </GlassCard>
            ))}
          </div>
        </section>
      )}

      {/* Property & Venue Status Registry Table */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Building2 className="h-5 w-5 text-[#6F4E37] dark:text-[#E6E0F0]" />
          <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Network Property Status Registry (Demo)
          </h2>
        </div>

        <GlassCard variant="strong" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#6F4E37]/12 dark:border-white/10 bg-[#E6E0F0]/45 dark:bg-white/5 text-[10px] font-extrabold uppercase tracking-wider text-[#4A3323] dark:text-[#E6E0F0]">
                <tr>
                  <th className="px-4 py-3">Property / Space</th>
                  <th className="px-4 py-3">Destination</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Network Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
                {portfolio.propertyStatuses.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3 font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {row.name}
                    </td>
                    <td className="px-4 py-3">
                      {row.city}, {row.country}
                    </td>
                    <td className="px-4 py-3 text-[var(--role-text-muted)]">{row.category}</td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={row.route}
                        className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
                      >
                        Inspect →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </section>
    </div>
  );
};
