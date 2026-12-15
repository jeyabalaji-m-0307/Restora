import React, { useMemo, useState } from 'react';
import {
  Award,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Crown,
  FolderKanban,
  Plus,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  LiquidGlassSelect,
  LiquidGlassSwitch,
  LiquidGlassTabs,
} from '../crystal';
import { useToast } from '../ui';
import { LUXURY_HOTELS } from '../../data/luxuryHotelsData';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import { maskCustomerId } from '../../services/operations/operationsCommandRules';

export const AdminGlobalReservationsPanel: React.FC = () => {
  const { bookings } = useOrderTracking();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (
        q &&
        !`${b.bookingCode} ${b.restaurantName} ${b.city} ${b.guestName}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bookings, query, statusFilter]);

  return (
    <GlassCard variant="strong" className="p-5 space-y-4" data-testid="admin-global-reservations">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <CalendarCheck className="h-3.5 w-3.5" />
            Cross-Property Booking Ledger
          </p>
          <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Global Reservation Overview ({bookings.length} Active Local Records)
          </h2>
          <p className="text-xs text-[var(--role-text-muted)]">
            Synced directly with shared customer, owner, and staff booking state. Guest contact numbers remain hidden for privacy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 h-9 px-3 rounded-xl bg-white/80 dark:bg-[#2A201B] border border-[#6F4E37]/18">
            <Search className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter code, venue, city..."
              aria-label="Filter global reservations"
              className="bg-transparent text-xs focus:outline-none w-44"
            />
          </div>
          <LiquidGlassTabs
            layoutGroupId="admin-global-res-status"
            size="sm"
            activeId={statusFilter}
            onChange={setStatusFilter}
            tabs={[
              { id: 'all', label: 'All', count: bookings.length },
              { id: 'confirmed', label: 'Confirmed', count: bookings.filter((b) => b.status === 'confirmed').length },
              { id: 'pending', label: 'Pending', count: bookings.filter((b) => b.status === 'pending').length },
              { id: 'completed', label: 'Completed', count: bookings.filter((b) => b.status === 'completed').length },
            ]}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-8 rounded-xl bg-[#F7F4FA]/70 dark:bg-white/4 border border-dashed border-[#6F4E37]/18 text-center space-y-2">
          <p className="text-xs font-bold">No reservations match your filter criteria.</p>
          <CrystalSecondaryButton
            size="sm"
            onClick={() => {
              setStatusFilter('all');
              setQuery('');
            }}
          >
            Reset Filters
          </CrystalSecondaryButton>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#6F4E37]/14 dark:border-white/10 text-[10px] font-extrabold uppercase tracking-wider text-[var(--role-text-muted)]">
              <tr>
                <th className="py-2.5 pr-3">Booking Code</th>
                <th className="py-2.5 px-3">Venue &amp; City</th>
                <th className="py-2.5 px-3">Guest Ref</th>
                <th className="py-2.5 px-3">Date &amp; Time</th>
                <th className="py-2.5 px-3">Table / Party</th>
                <th className="py-2.5 pl-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
              {filtered.map((res) => (
                <tr key={res.id} className="hover:bg-[#E6E0F0]/25 dark:hover:bg-white/4">
                  <td className="py-2.5 pr-3 font-mono font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                    {res.bookingCode}
                  </td>
                  <td className="py-2.5 px-3">
                    <p className="font-bold">{res.restaurantName}</p>
                    <p className="text-[11px] text-[var(--role-text-muted)]">{res.city}</p>
                  </td>
                  <td className="py-2.5 px-3">
                    <p className="font-semibold">{res.guestName}</p>
                    <p className="font-mono text-[10px] text-[var(--role-text-muted)]">
                      ID {maskCustomerId(res.id)} · Contact Masked
                    </p>
                  </td>
                  <td className="py-2.5 px-3 tabular-nums">
                    {res.date} · {res.time}
                  </td>
                  <td className="py-2.5 px-3">
                    Table {res.tableNumber} ({res.partySize} guests)
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <span className="px-2.5 py-0.5 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 text-[10px] font-extrabold uppercase">
                      {res.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </GlassCard>
  );
};

export const AdminPropertyOnboardingAndCategoriesPanel: React.FC = () => {
  const { toast } = useToast();
  const {
    propertyCategories,
    addPropertyCategory,
    togglePropertyCategory,
    hotelApprovalStatus,
    updateHotelApprovalStatus,
    onboardedHotels,
    addOnboardedHotel,
  } = useRestora3Ecosystem();

  const [hotelName, setHotelName] = useState('');
  const [hotelCity, setHotelCity] = useState('Bengaluru');
  const [hotelCategory, setHotelCategory] = useState(
    propertyCategories[0]?.name ?? 'Heritage Palace & Courtyard'
  );
  const [linkedRestaurant, setLinkedRestaurant] = useState('');

  const [catName, setCatName] = useState('');
  const [catScope, setCatScope] = useState<'hotel' | 'restaurant' | 'both'>('both');
  const [catDesc, setCatDesc] = useState('');

  const allProperties = useMemo(() => {
    const base = LUXURY_HOTELS.map((h) => ({
      id: h.id,
      name: h.name,
      city: h.city,
      category: h.propertyCategory,
      linkedRestaurantName: `${h.featuredRestaurantIds.length} linked venue(s)`,
      status: hotelApprovalStatus[h.id] ?? 'approved',
      isCustom: false,
    }));
    const custom = onboardedHotels.map((h) => ({
      id: h.id,
      name: h.name,
      city: h.city,
      category: h.category,
      linkedRestaurantName: h.linkedRestaurantName,
      status: hotelApprovalStatus[h.id] ?? h.status,
      isCustom: true,
    }));
    return [...custom, ...base];
  }, [hotelApprovalStatus, onboardedHotels]);

  const handleOnboardProperty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotelName.trim() || !linkedRestaurant.trim()) return;
    const created = addOnboardedHotel({
      name: hotelName.trim(),
      city: hotelCity.trim(),
      category: hotelCategory,
      starRating: 5,
      linkedRestaurantName: linkedRestaurant.trim(),
    });
    toast({
      title: `Submitted ${created.name} for approval`,
      description: 'Added to the Property Approval Workflow queue below.',
      variant: 'success',
    });
    setHotelName('');
    setLinkedRestaurant('');
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    addPropertyCategory({
      name: catName.trim(),
      scope: catScope,
      description: catDesc.trim() || 'Curated luxury hospitality category.',
    });
    toast({ title: `Category "${catName.trim()}" added`, variant: 'success' });
    setCatName('');
    setCatDesc('');
  };

  return (
    <div className="space-y-5" data-testid="admin-onboarding-and-categories">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Hotel & Restaurant Onboarding Form */}
        <GlassCard variant="strong" className="lg:col-span-5 p-5 space-y-4">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" />
              Partner Onboarding Intake
            </p>
            <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Onboard Luxury Hotel &amp; Restaurant
            </h3>
          </div>
          <form onSubmit={handleOnboardProperty} className="space-y-3">
            <GlassInput
              label="Hotel / Resort Name"
              placeholder="e.g., The Veranda Palace Bengaluru"
              value={hotelName}
              onChange={(e) => setHotelName(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-2.5">
              <GlassInput
                label="Destination City"
                value={hotelCity}
                onChange={(e) => setHotelCity(e.target.value)}
                required
              />
              <LiquidGlassSelect
                label="Property Category"
                size="sm"
                value={hotelCategory}
                onChange={setHotelCategory}
                options={propertyCategories.map((c) => ({ value: c.name, label: c.name }))}
              />
            </div>
            <GlassInput
              label="Signature Dining Restaurant"
              placeholder="e.g., Monsoon Botanical Conservatory"
              value={linkedRestaurant}
              onChange={(e) => setLinkedRestaurant(e.target.value)}
              required
            />
            <CrystalPrimaryButton
              type="submit"
              size="sm"
              data-testid="admin-onboard-property-btn"
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Submit to Approval Workflow
            </CrystalPrimaryButton>
          </form>
        </GlassCard>

        {/* Property Approval Workflow Table */}
        <GlassCard variant="strong" className="lg:col-span-7 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                Property Approval Workflow
              </p>
              <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Approve, Hold, or Suspend Network Properties
              </h3>
            </div>
            <span className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
              {allProperties.filter((p) => p.status === 'pending').length} Pending
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#6F4E37]/12 dark:border-white/10 text-[10px] font-extrabold uppercase text-[var(--role-text-muted)]">
                <tr>
                  <th className="py-2 pr-3">Property</th>
                  <th className="py-2 px-3">Category</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 pl-3 text-right">Workflow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
                {allProperties.map((prop) => (
                  <tr key={prop.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-extrabold">{prop.name}</p>
                      <p className="text-[11px] text-[var(--role-text-muted)]">
                        {prop.city} · {prop.linkedRestaurantName}
                      </p>
                    </td>
                    <td className="py-2.5 px-3">{prop.category}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold uppercase ${
                          prop.status === 'approved'
                            ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300'
                            : prop.status === 'pending'
                            ? 'bg-amber-500/18 text-amber-800 dark:text-amber-300'
                            : 'bg-rose-500/16 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {prop.status}
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 text-right whitespace-nowrap space-x-1.5">
                      {prop.status !== 'approved' && (
                        <CrystalPrimaryButton
                          size="sm"
                          onClick={() => {
                            updateHotelApprovalStatus(prop.id, prop.name, 'approved');
                            toast({ title: `${prop.name} approved`, variant: 'success' });
                          }}
                          leftIcon={<CheckCircle2 className="h-3 w-3" />}
                        >
                          Approve
                        </CrystalPrimaryButton>
                      )}
                      {prop.status !== 'suspended' && (
                        <CrystalSecondaryButton
                          size="sm"
                          onClick={() => {
                            updateHotelApprovalStatus(prop.id, prop.name, 'suspended');
                            toast({ title: `${prop.name} placed on hold`, variant: 'info' });
                          }}
                          leftIcon={<XCircle className="h-3 w-3" />}
                        >
                          Hold
                        </CrystalSecondaryButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>

      {/* Property Categories Management */}
      <GlassCard variant="strong" className="p-5 space-y-4" data-testid="admin-property-categories">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <FolderKanban className="h-3.5 w-3.5" />
              Taxonomy Governance
            </p>
            <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Property &amp; Dining Categories
            </h3>
          </div>
        </div>

        <form onSubmit={handleAddCategory} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <GlassInput
              label="Category Name"
              placeholder="e.g., Desert Camp Gastronomy"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
            />
          </div>
          <div className="md:col-span-3">
            <LiquidGlassSelect
              label="Applies To"
              size="sm"
              value={catScope}
              onChange={(v) => setCatScope(v as 'hotel' | 'restaurant' | 'both')}
              options={[
                { value: 'both', label: 'Hotels & Restaurants' },
                { value: 'hotel', label: 'Luxury Hotels' },
                { value: 'restaurant', label: 'Restaurants Only' },
              ]}
            />
          </div>
          <div className="md:col-span-3">
            <GlassInput
              label="Description"
              placeholder="Short taxonomy summary"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
            />
          </div>
          <div className="md:col-span-2">
            <CrystalPrimaryButton type="submit" size="sm" className="w-full">
              Add Category
            </CrystalPrimaryButton>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {propertyCategories.map((cat) => (
            <div
              key={cat.id}
              className="p-3.5 rounded-xl bg-white/80 dark:bg-white/6 border border-[#6F4E37]/14 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate">
                  {cat.name}{' '}
                  <span className="text-[10px] font-bold uppercase text-[#6F4E37] dark:text-[#E6E0F0] ml-1">
                    ({cat.scope})
                  </span>
                </p>
                <p className="text-[11px] text-[var(--role-text-muted)] truncate">
                  {cat.description}
                </p>
              </div>
              <LiquidGlassSwitch
                checked={cat.active}
                onChange={() => {
                  togglePropertyCategory(cat.id);
                  toast({
                    title: `${cat.name} ${cat.active ? 'disabled' : 'enabled'}`,
                    variant: 'info',
                  });
                }}
                aria-label={`Toggle category ${cat.name}`}
              />
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};

export const AdminMembershipConfigPanel: React.FC = () => {
  const { toast } = useToast();
  const { membershipTierConfigs, updateMembershipTierConfig } = useRestora3Ecosystem();

  return (
    <GlassCard variant="strong" className="p-6 space-y-4" data-testid="admin-membership-config">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <Crown className="h-3.5 w-3.5" />
            RESTORA Membership Configuration (Illustrative Demo Rules)
          </p>
          <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            5-Tier Loyalty &amp; Points Multipliers
          </h2>
          <p className="text-xs text-[var(--role-text-muted)]">
            Configure illustrative points thresholds and reward multipliers across Explorer, Silver, Gold, Platinum, and RESTORA Black.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 text-[10px] font-extrabold uppercase text-[#4A3323] dark:text-[#E6E0F0]">
          <Award className="h-3 w-3" />
          Local Demo Config
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#6F4E37]/14 dark:border-white/10 text-[10px] font-extrabold uppercase text-[var(--role-text-muted)]">
            <tr>
              <th className="py-2.5 pr-3">Tier</th>
              <th className="py-2.5 px-3">Min Points</th>
              <th className="py-2.5 px-3">Multiplier</th>
              <th className="py-2.5 px-3">Illustrative Perks</th>
              <th className="py-2.5 pl-3 text-right">Active</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
            {membershipTierConfigs.map((tier) => (
              <tr key={tier.id}>
                <td className="py-3 pr-3 font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {tier.name}
                </td>
                <td className="py-3 px-3 w-32">
                  <input
                    type="number"
                    min={0}
                    step={500}
                    aria-label={`${tier.name} minimum points`}
                    value={tier.minPoints}
                    onChange={(e) =>
                      updateMembershipTierConfig(tier.id, {
                        minPoints: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-24 h-8 px-2 rounded-lg bg-white/85 dark:bg-[#2A201B] border border-[#6F4E37]/20 font-mono text-xs font-bold tabular-nums"
                  />
                </td>
                <td className="py-3 px-3 w-28">
                  <input
                    type="number"
                    min={1}
                    max={5}
                    step={0.25}
                    aria-label={`${tier.name} multiplier`}
                    value={tier.pointsMultiplier}
                    onChange={(e) =>
                      updateMembershipTierConfig(tier.id, {
                        pointsMultiplier: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                    className="w-20 h-8 px-2 rounded-lg bg-white/85 dark:bg-[#2A201B] border border-[#6F4E37]/20 font-mono text-xs font-bold tabular-nums"
                  />
                </td>
                <td className="py-3 px-3 text-[11px] text-[var(--role-text-muted)]">
                  {tier.illustrativePerks}
                </td>
                <td className="py-3 pl-3 text-right">
                  <div className="inline-flex justify-end">
                    <LiquidGlassSwitch
                      checked={tier.enabled}
                      onChange={(next) => {
                        updateMembershipTierConfig(tier.id, { enabled: next });
                        toast({
                          title: `${tier.name} tier ${next ? 'enabled' : 'paused'} (demo)`,
                          variant: 'info',
                        });
                      }}
                      aria-label={`Enable ${tier.name} tier`}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
};
