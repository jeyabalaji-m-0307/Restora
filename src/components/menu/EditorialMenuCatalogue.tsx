import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Maximize2,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  GlassCard,
  GlassModal,
  LiquidGlassSelectionChip,
  LiquidGlassTabs,
} from '../crystal';
import { formatINR } from '../../data/indianDemoData';
import type { DraftFoodLine } from '../../hooks/useBookingDraft';
import type { MenuCategory, MenuItem } from '../../types';

export interface EditorialMenuCatalogueProps {
  restaurantName: string;
  categories: MenuCategory[];
  items: MenuItem[];
  cart: DraftFoodLine[];
  specialInstructions?: string;
  onUpdateSpecialInstructions?: (notes: string) => void;
  onAddItem: (item: MenuItem) => void;
  onUpdateQty: (lineKey: string, delta: number) => void;
  onProceedToCheckout?: () => void;
}

const DIETARY_META: Record<
  MenuItem['dietary'],
  { label: string; dotClass: string; badgeClass: string }
> = {
  veg: {
    label: 'Vegetarian',
    dotClass: 'bg-emerald-600 border-emerald-700',
    badgeClass: 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/25',
  },
  vegan: {
    label: 'Plant-Based',
    dotClass: 'bg-teal-600 border-teal-700',
    badgeClass: 'bg-teal-500/12 text-teal-800 dark:text-teal-300 border-teal-500/25',
  },
  non_veg: {
    label: 'Non-Vegetarian',
    dotClass: 'bg-rose-600 border-rose-700',
    badgeClass: 'bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/25',
  },
};

export const EditorialMenuCatalogue: React.FC<EditorialMenuCatalogueProps> = ({
  restaurantName,
  categories,
  items,
  cart,
  specialInstructions = '',
  onUpdateSpecialInstructions,
  onAddItem,
  onUpdateQty,
  onProceedToCheckout,
}) => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'non_veg' | 'vegan'>('all');
  const [sortOrder, setSortOrder] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [inspectedDish, setInspectedDish] = useState<MenuItem | null>(null);
  const [fullScreenExplore, setFullScreenExplore] = useState(false);

  useEffect(() => {
    if (!fullScreenExplore) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullScreenExplore(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullScreenExplore]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      const archived = (item as MenuItem & { is_archived?: boolean }).is_archived;
      if (archived) return false;
      if (selectedCategory !== 'all' && item.category_id !== selectedCategory) return false;
      if (dietFilter !== 'all' && item.dietary !== dietFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.description ?? ''} ${(item.allergens ?? []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortOrder === 'price_asc') {
      return [...list].sort((a, b) => a.price_cents - b.price_cents);
    }
    if (sortOrder === 'price_desc') {
      return [...list].sort((a, b) => b.price_cents - a.price_cents);
    }
    return [...list].sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.sort_order - b.sort_order);
  }, [dietFilter, items, searchQuery, selectedCategory, sortOrder]);

  const subtotalInr = useMemo(
    () => cart.reduce((sum, line) => sum + line.unitPriceInr * line.quantity, 0),
    [cart]
  );
  const cgstInr = Math.round(subtotalInr * 0.025);
  const sgstInr = Math.round(subtotalInr * 0.025);
  const grandTotalInr = subtotalInr + cgstInr + sgstInr;
  const totalCount = cart.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <div className="space-y-5" data-testid="editorial-menu-catalogue">
      {/* Editorial Header Banner */}
      <GlassCard variant="strong" className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <ChefHat className="h-3.5 w-3.5" />
              <span>{restaurantName} · Digital Menu Book</span>
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Curated Courses &amp; Chef Specials
            </h2>
          </div>

          {/* Search & Quick Dietary Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-64 min-w-[200px]">
              <Search className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dish, spice, ingredient..."
                aria-label="Search menu items"
                className="w-full h-10 pl-10 pr-3.5 rounded-2xl bg-white/80 dark:bg-white/8 border border-[#6F4E37]/16 dark:border-white/14 text-xs font-medium text-[#2C1E15] dark:text-[#F4F1F8] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/30"
              />
            </div>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
              aria-label="Sort menu items"
              className="h-10 px-3 rounded-2xl bg-white/80 dark:bg-white/8 border border-[#6F4E37]/16 dark:border-white/14 text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8]"
            >
              <option value="featured">Chef Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>

            <button
              type="button"
              onClick={() => setFullScreenExplore(true)}
              data-testid="menu-fullscreen-explore-btn"
              className="h-10 px-3.5 rounded-2xl crystal-glass text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0] hover:border-[#6F4E37]/40 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Full-Screen Menu</span>
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="overflow-x-auto no-scrollbar pb-1">
          <LiquidGlassTabs
            activeId={selectedCategory}
            onChange={setSelectedCategory}
            layoutGroupId="editorial-menu-cat-tabs"
            size="sm"
            tabs={[
              { id: 'all', label: 'All Courses', count: items.length },
              ...categories
                .filter((c) => c.is_active !== false)
                .map((cat) => ({
                  id: cat.id,
                  label: cat.name,
                  count: items.filter((i) => i.category_id === cat.id).length,
                })),
            ]}
          />
        </div>

        {/* Dietary Chips */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#6F4E37]/10 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'All Dietary' },
                { id: 'veg', label: 'Pure Veg' },
                { id: 'vegan', label: 'Plant-Based' },
                { id: 'non_veg', label: 'Non-Veg' },
              ] as const
            ).map((chip) => (
              <LiquidGlassSelectionChip
                key={chip.id}
                label={chip.label}
                selected={dietFilter === chip.id}
                onClick={() => setDietFilter(chip.id)}
                className="!h-8 !px-3 !text-xs"
              />
            ))}
          </div>
          <span className="text-xs font-semibold text-[var(--role-text-muted)] tabular-nums">
            Showing {visibleItems.length} {visibleItems.length === 1 ? 'dish' : 'dishes'}
          </span>
        </div>
      </GlassCard>

      {/* Main Catalogue Grid + Cart Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={cart.length > 0 ? 'lg:col-span-8 space-y-4' : 'lg:col-span-12'}>
          {visibleItems.length === 0 ? (
            <GlassCard className="p-10 text-center space-y-2.5">
              <Utensils className="h-8 w-8 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
              <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {items.length === 0
                  ? 'Menu catalogue currently unavailable'
                  : 'No dishes match your active filters'}
              </h3>
              <p className="text-xs text-[var(--role-text-muted)] max-w-md mx-auto">
                {items.length === 0
                  ? `${restaurantName} has not published live dishes in Supabase yet.`
                  : 'Try clearing your search term or switching dietary/category filters.'}
              </p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {visibleItems.map((item) => {
                const existingLine = cart.find((l) => l.dishId === item.id);
                const qty = existingLine?.quantity ?? 0;
                const dMeta = DIETARY_META[item.dietary] ?? DIETARY_META.veg;
                const prepMins = (item as MenuItem & { preparation_time_mins?: number })
                  .preparation_time_mins;

                return (
                  <GlassCard
                    key={item.id}
                    interactive
                    className="overflow-hidden flex flex-col justify-between group border border-[#6F4E37]/12 dark:border-white/10"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setInspectedDish(item)}
                        className="relative block w-full aspect-[16/10] bg-[#E6E0F0]/55 dark:bg-[#2A201B] overflow-hidden cursor-pointer text-left"
                      >
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          />
                        ) : (
                          <div className="h-full w-full flex flex-col items-center justify-center gap-1.5 text-[#6F4E37]/55 dark:text-[#E6E0F0]/55">
                            <Utensils className="h-8 w-8" />
                            <span className="text-[11px] font-semibold">Culinary Plate</span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1C140F]/70 via-transparent to-transparent opacity-80" />
                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                          <span
                            className={`px-2.5 py-1 rounded-xl text-[10px] font-extrabold backdrop-blur-md border inline-flex items-center gap-1.5 bg-white/90 dark:bg-[#241A15]/90 ${dMeta.badgeClass}`}
                          >
                            <span className={`h-2 w-2 rounded-full border ${dMeta.dotClass}`} />
                            {dMeta.label}
                          </span>
                          {item.is_featured && (
                            <span className="px-2.5 py-1 rounded-xl bg-[#6F4E37] text-white text-[10px] font-extrabold inline-flex items-center gap-1 shadow-sm">
                              <Sparkles className="h-2.5 w-2.5" />
                              Chef Special
                            </span>
                          )}
                        </div>
                        {!item.is_available && (
                          <span className="absolute inset-0 bg-[#1C140F]/65 backdrop-blur-xs flex items-center justify-center text-xs font-extrabold uppercase tracking-widest text-white">
                            Currently Unavailable
                          </span>
                        )}
                      </button>

                      <div className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3
                            onClick={() => setInspectedDish(item)}
                            className="text-sm sm:text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] leading-snug cursor-pointer hover:text-[#6F4E37] dark:hover:text-[#E6E0F0]"
                          >
                            {item.name}
                          </h3>
                          <span className="text-sm font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums shrink-0">
                            {formatINR(item.price_cents / 100)}
                          </span>
                        </div>
                        {item.description && (
                          <p className="text-xs text-[var(--role-text-muted)] line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold text-[var(--role-text-muted)]">
                          {prepMins ? (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0]" />
                              {prepMins} mins prep
                            </span>
                          ) : null}
                          {Array.isArray(item.allergens) && item.allergens.length > 0 && (
                            <span>Contains: {item.allergens.join(', ')}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setInspectedDish(item)}
                        className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                      >
                        View Dish Details
                      </button>

                      {!item.is_available ? (
                        <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                          Sold Out
                        </span>
                      ) : qty === 0 ? (
                        <button
                          type="button"
                          onClick={() => onAddItem(item)}
                          className="h-8 px-3.5 rounded-xl crystal-mocha-surface text-white text-[11px] font-bold inline-flex items-center gap-1.5 hover:brightness-110 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add to Order</span>
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 rounded-xl bg-[#6F4E37] text-white px-2 py-1">
                          <button
                            type="button"
                            onClick={() =>
                              existingLine && onUpdateQty(existingLine.lineKey, -1)
                            }
                            aria-label={`Remove ${item.name}`}
                            className="h-5 w-5 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onAddItem(item)}
                            aria-label={`Add another ${item.name}`}
                            className="h-5 w-5 rounded-lg hover:bg-white/15 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Venue Cart Summary */}
        {cart.length > 0 && (
          <GlassCard variant="strong" className="lg:col-span-4 p-5 space-y-4 lg:sticky lg:top-24">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#6F4E37]/12 dark:border-white/10">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
                <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Order Summary ({totalCount})
                </h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-[#E6E0F0] dark:bg-white/10 text-[#6F4E37] dark:text-[#E6E0F0]">
                Venue Locked
              </span>
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {cart.map((line) => (
                <div
                  key={line.lineKey}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                      {line.name}
                    </p>
                    <p className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
                      {formatINR(line.unitPriceInr)} × {line.quantity}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1 rounded-lg bg-[#E6E0F0]/65 dark:bg-white/10 px-1.5 py-0.5">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(line.lineKey, -1)}
                      className="h-5 w-5 rounded hover:bg-black/10 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-4 text-center font-bold tabular-nums">{line.quantity}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(line.lineKey, 1)}
                      className="h-5 w-5 rounded hover:bg-black/10 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {onUpdateSpecialInstructions && (
              <div>
                <label className="block text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0] mb-1">
                  Chef Special Instructions
                </label>
                <input
                  type="text"
                  value={specialInstructions}
                  onChange={(e) => onUpdateSpecialInstructions(e.target.value)}
                  placeholder="Spice preference, Jain preparation, allergies..."
                  className="w-full h-9 px-3 rounded-xl bg-white/75 dark:bg-white/8 border border-[#6F4E37]/15 text-xs"
                />
              </div>
            )}

            <div className="space-y-1.5 pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 text-xs">
              <div className="flex justify-between text-[var(--role-text-muted)]">
                <span>Subtotal</span>
                <span className="tabular-nums font-semibold">{formatINR(subtotalInr)}</span>
              </div>
              <div className="flex justify-between text-[var(--role-text-muted)]">
                <span>CGST (2.5%) + SGST (2.5%)</span>
                <span className="tabular-nums font-semibold">{formatINR(cgstInr + sgstInr)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] pt-1">
                <span>Total (INR)</span>
                <span className="tabular-nums">{formatINR(grandTotalInr)}</span>
              </div>
            </div>

            {onProceedToCheckout && (
              <CrystalPrimaryButton
                size="sm"
                className="w-full"
                onClick={onProceedToCheckout}
                leftIcon={<CheckCircle2 className="h-4 w-4" />}
              >
                Continue with Reservation &amp; Order
              </CrystalPrimaryButton>
            )}
          </GlassCard>
        )}
      </div>

      {/* Dish Detail Modal */}
      <GlassModal
        open={Boolean(inspectedDish)}
        onClose={() => setInspectedDish(null)}
        title={inspectedDish?.name ?? 'Dish Details'}
        subtitle={restaurantName}
      >
        {inspectedDish && (
          <div className="space-y-4">
            {inspectedDish.image_url && (
              <img
                src={inspectedDish.image_url}
                alt={inspectedDish.name}
                className="w-full h-56 object-cover rounded-2xl border border-[#6F4E37]/15"
              />
            )}
            <div className="flex items-center justify-between gap-3">
              <span className="px-3 py-1 rounded-xl bg-[#E6E0F0] dark:bg-white/10 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                {(DIETARY_META[inspectedDish.dietary] ?? DIETARY_META.veg).label}
              </span>
              <span className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                {formatINR(inspectedDish.price_cents / 100)}
              </span>
            </div>
            <p className="text-sm text-[var(--role-text-muted)] leading-relaxed">
              {inspectedDish.description || 'Prepared fresh to order in the restaurant kitchen.'}
            </p>
            {Array.isArray(inspectedDish.allergens) && inspectedDish.allergens.length > 0 && (
              <p className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                Allergens: {inspectedDish.allergens.join(', ')}
              </p>
            )}
            {inspectedDish.is_available && (
              <CrystalPrimaryButton
                className="w-full"
                onClick={() => {
                  onAddItem(inspectedDish);
                  setInspectedDish(null);
                }}
                leftIcon={<Plus className="h-4 w-4" />}
              >
                Add to Order ({formatINR(inspectedDish.price_cents / 100)})
              </CrystalPrimaryButton>
            )}
          </div>
        )}
      </GlassModal>

      {/* Immersive Full-Screen Digital Menu Exploration Mode */}
      {fullScreenExplore && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${restaurantName} full-screen digital menu`}
          className="fixed inset-0 z-50 bg-[var(--role-bg)]/96 backdrop-blur-2xl flex flex-col overflow-hidden"
        >
          <div className="px-4 sm:px-8 py-4 border-b border-[#6F4E37]/14 dark:border-white/10 crystal-glass-strong flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#6F4E37] dark:text-[#E6E0F0]">
                Full-Screen Culinary Lookbook
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#2C1E15] dark:text-[#F4F1F8]">
                {restaurantName} · Digital Menu
              </h2>
            </div>

            <div className="flex items-center gap-2.5">
              {totalCount > 0 && (
                <span className="px-3 py-1.5 rounded-xl crystal-mocha-surface text-white text-xs font-bold tabular-nums">
                  {totalCount} in bag · {formatINR(grandTotalInr)}
                </span>
              )}
              <button
                type="button"
                onClick={() => setFullScreenExplore(false)}
                aria-label="Exit full-screen menu"
                className="h-10 px-3.5 rounded-2xl crystal-glass text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
                <span>Close</span>
              </button>
            </div>
          </div>

          <div className="px-4 sm:px-8 py-3 border-b border-[#6F4E37]/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="overflow-x-auto no-scrollbar">
              <LiquidGlassTabs
                activeId={selectedCategory}
                onChange={setSelectedCategory}
                layoutGroupId="editorial-fullscreen-cat-tabs"
                size="sm"
                tabs={[
                  { id: 'all', label: 'All Courses', count: items.length },
                  ...categories
                    .filter((c) => c.is_active !== false)
                    .map((cat) => ({
                      id: cat.id,
                      label: cat.name,
                      count: items.filter((i) => i.category_id === cat.id).length,
                    })),
                ]}
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'veg', 'vegan', 'non_veg'] as const).map((diet) => (
                <LiquidGlassSelectionChip
                  key={diet}
                  label={diet === 'all' ? 'All' : diet === 'veg' ? 'Veg' : diet === 'vegan' ? 'Vegan' : 'Non-Veg'}
                  selected={dietFilter === diet}
                  onClick={() => setDietFilter(diet)}
                  className="!h-8 !px-3 !text-xs"
                />
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
            <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleItems.map((item) => {
                const dMeta = DIETARY_META[item.dietary] ?? DIETARY_META.veg;
                const qty = cart.find((l) => l.dishId === item.id)?.quantity ?? 0;
                return (
                  <GlassCard
                    key={`fs-${item.id}`}
                    variant="platinum"
                    interactive
                    className="overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt={item.name}
                          loading="lazy"
                          className="w-full aspect-[16/10] object-cover"
                        />
                      )}
                      <div className="p-4 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                            {item.name}
                          </h3>
                          <span className="text-sm font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums shrink-0">
                            {formatINR(item.price_cents / 100)}
                          </span>
                        </div>
                        <span className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold ${dMeta.badgeClass}`}>
                          {dMeta.label}
                        </span>
                        <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
                          {item.description || 'Prepared fresh to order.'}
                        </p>
                        {Array.isArray(item.allergens) && item.allergens.length > 0 && (
                          <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                            Allergens: {item.allergens.join(', ')}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="p-4 pt-0">
                      {item.is_available ? (
                        <CrystalPrimaryButton
                          size="sm"
                          className="w-full"
                          onClick={() => onAddItem(item)}
                          leftIcon={<Plus className="h-3.5 w-3.5" />}
                        >
                          {qty > 0 ? `Add Another (${qty} in bag)` : 'Add to Order'}
                        </CrystalPrimaryButton>
                      ) : (
                        <span className="text-xs font-semibold text-[var(--role-text-muted)]">
                          Currently unavailable
                        </span>
                      )}
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
