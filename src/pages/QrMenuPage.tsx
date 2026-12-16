import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Droplets,
  Flame,
  Info,
  Lock,
  MapPin,
  Mic,
  MicOff,
  Minus,
  Phone,
  Plus,
  QrCode,
  Receipt,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Star,
  UserPlus,
  Utensils,
} from 'lucide-react';
import { RestoraLogo } from '../components/brand/RestoraLogo';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassModal,
  LiquidGlassSelectionChip,
  LiquidGlassTabs,
} from '../components/crystal';
import { OrderProgressCard } from '../components/orders/OrderStatusCard';
import { useToast } from '../components/ui';
import { isDemoModeEnabled } from '../config/environment';
import {
  DEMO_INDIAN_RESTAURANTS,
  DEMO_MENU_CATEGORIES,
  DEMO_MENU_ITEMS,
  formatINR,
} from '../data/indianDemoData';
import { RECOVERED_SHOWCASE_MENU_ITEMS } from '../data/showcaseRecovery';
import { isUuid } from '../services/dynamicBackendSync';
import { useAuth } from '../hooks/useAuth';
import { useBookingDraft, type DraftFoodLine } from '../hooks/useBookingDraft';
import { useLiveCatalog } from '../hooks/useLiveCatalog';
import { useOrderTracking } from '../hooks/useOrderTracking';
import { useQrRegistry } from '../hooks/useQrRegistry';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { createQrMenuService } from '../services/qrMenuService';
import {
  formatRestoraTableIdentifier,
  resolveTableQrSession,
} from '../services/qr/qrRegistryService';
import type { MenuItem, QrMenuPayload } from '../types';

type SpiceLevel = 'Mild' | 'Medium' | 'Fiery';

interface DishAddon {
  id: string;
  label: string;
  priceInr: number;
}

interface DishEnrichment {
  prepMinutes: number;
  rating: number;
  defaultSpice: SpiceLevel;
  ingredients: string[];
  addons: DishAddon[];
}

interface CustomizedCartLine {
  lineKey: string;
  dish: MenuItem;
  qty: number;
  spiceLevel: SpiceLevel;
  addons: DishAddon[];
  specialInstructions: string;
  unitTotalInr: number;
}

const DEFAULT_ADDONS: DishAddon[] = [
  { id: 'addon-ghee', label: 'A2 Saffron Ghee Finish', priceInr: 90 },
  { id: 'addon-naan', label: 'Charred Garlic Naan Side', priceInr: 120 },
  { id: 'addon-raita', label: 'Roasted Cumin Boondi Raita', priceInr: 85 },
  { id: 'addon-jain', label: 'No Onion / No Garlic Prep', priceInr: 0 },
];

const DISH_METADATA: Record<string, Partial<DishEnrichment>> = {
  'dish-dal-bukhara': {
    prepMinutes: 16,
    rating: 4.9,
    defaultSpice: 'Mild',
    ingredients: ['Whole Black Urad Lentils', 'Heirloom Tomato Puree', 'White Churn Butter', 'Fenugreek Leaves', 'Aged Ginger'],
  },
  'dish-laal-maas': {
    prepMinutes: 24,
    rating: 4.9,
    defaultSpice: 'Fiery',
    ingredients: ['Mathania Red Chillies', 'Slow-Braised Mutton', 'Smoked Clove Oil', 'Garlic Paste', 'Curd Reduction'],
  },
  'dish-truffle-kulcha': {
    prepMinutes: 12,
    rating: 4.8,
    defaultSpice: 'Mild',
    ingredients: ['Black Truffle Butter', 'Sourdough Tandoor Dough', 'Aged Cheddar', 'Sea Salt Flakes', 'Chives'],
  },
  'dish-paneer-tikka': {
    prepMinutes: 15,
    rating: 4.8,
    defaultSpice: 'Medium',
    ingredients: ['Artisanal Malai Paneer', 'Hung Curd Marinade', 'Kashmiri Chilli', 'Charred Bell Peppers', 'Chaat Masala'],
  },
  'dish-galouti-kebab': {
    prepMinutes: 18,
    rating: 4.9,
    defaultSpice: 'Medium',
    ingredients: ['Smoked Minced Lamb', 'Saffron Rose Water', '32-Spice Potli Masala', 'Ulte Tawe Ka Paratha'],
  },
  'dish-saffron-biryani': {
    prepMinutes: 22,
    rating: 4.9,
    defaultSpice: 'Medium',
    ingredients: ['Aged Basmati Rice', 'Kashmiri Saffron Strands', 'Caramelized Shallots', 'Mint & Kewra Essence'],
  },
};

function getDishDetails(dish: MenuItem): DishEnrichment {
  const custom = DISH_METADATA[dish.id];
  return {
    prepMinutes: custom?.prepMinutes ?? (dish.category_id === 'cat-desserts' ? 10 : 18),
    rating: custom?.rating ?? (dish.is_featured ? 4.9 : 4.7),
    defaultSpice:
      custom?.defaultSpice ??
      (dish.category_id === 'cat-desserts' ? 'Mild' : dish.dietary === 'non_veg' ? 'Medium' : 'Mild'),
    ingredients: custom?.ingredients ?? [
      'Chef-Selected Seasonal Produce',
      'Cold-Pressed Spices',
      'House Herb Infusion',
      'Artisanal Garnish',
    ],
    addons:
      dish.category_id === 'cat-desserts'
        ? [
            { id: 'addon-pistachio', label: 'Roasted Iranian Pistachio Crunch', priceInr: 75 },
            { id: 'addon-rabri', label: 'Warm Saffron Rabri Pour', priceInr: 110 },
          ]
        : DEFAULT_ADDONS,
  };
}

export const QrMenuPage: React.FC = () => {
  const { restaurantId, tableId, token: paramToken } = useParams<{
    restaurantId?: string;
    tableId?: string;
    token?: string;
  }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const prefersReduced = useReducedMotion();
  const { isAuthenticated, profile } = useAuth();
  const { restaurants: liveCatalogRestaurants } = useLiveCatalog();
  const { records: qrRecords, recordScan } = useQrRegistry();
  const { getQrCart, setQrCartItems, clearQrCart } = useBookingDraft();
  const { bookings, tables, orders, placeFoodOrder, sendAssistanceRequest } = useOrderTracking();

  const resolvedToken = searchParams.get('token') ?? paramToken ?? null;
  const isBareMenuDirectory = !restaurantId && !tableId && !resolvedToken;
  const demoAllowed = isDemoModeEnabled();
  const [manualTokenInput, setManualTokenInput] = useState('');
  const [liveRpcMenu, setLiveRpcMenu] = useState<QrMenuPayload | null>(null);
  const [, setLiveMenuLoading] = useState<boolean>(
    !demoAllowed && Boolean(resolvedToken) && isSupabaseConfigured
  );

  useEffect(() => {
    if (demoAllowed || !resolvedToken || !isSupabaseConfigured || !supabase) {
      setLiveMenuLoading(false);
      return;
    }
    let active = true;
    setLiveMenuLoading(true);
    void createQrMenuService(supabase)
      .resolveMenuByToken(resolvedToken)
      .then((res) => {
        if (!active) return;
        if (res.data) {
          setLiveRpcMenu(res.data);
        }
        setLiveMenuLoading(false);
      });
    return () => {
      active = false;
    };
  }, [demoAllowed, resolvedToken]);

  const resolution = useMemo(
    () =>
      resolveTableQrSession({
        registry: qrRecords,
        restaurants: demoAllowed ? DEMO_INDIAN_RESTAURANTS : liveCatalogRestaurants,
        tables,
        reservations: bookings,
        restaurantId,
        tableId,
        token: resolvedToken,
      }),
    [bookings, demoAllowed, liveCatalogRestaurants, qrRecords, resolvedToken, restaurantId, tableId, tables]
  );

  const liveMenuItemsList = useMemo<MenuItem[]>(() => {
    if (demoAllowed) return DEMO_MENU_ITEMS;
    if (liveRpcMenu) {
      return (liveRpcMenu.items ?? []).map((it, idx) => ({
        ...it,
        restaurant_id: liveRpcMenu.restaurant.id,
        sort_order: idx + 1,
      }));
    }
    if (resolution.ok && !isUuid(resolution.restaurant.id)) {
      return RECOVERED_SHOWCASE_MENU_ITEMS.filter(
        (m) => m.restaurant_id === resolution.restaurant.id
      );
    }
    return [];
  }, [demoAllowed, liveRpcMenu, resolution]);

  useEffect(() => {
    if (resolution.ok) {
      recordScan(resolution.record.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolution.ok ? resolution.record.id : 'invalid']);

  const [activeCategory, setActiveCategory] = useState('all');
  const [dietaryFilter, setDietaryFilter] = useState<'all' | 'veg' | 'vegan' | 'non_veg'>('all');
  const [cartOpen, setCartOpen] = useState(false);
  const [orderPlacedCode, setOrderPlacedCode] = useState<string | null>(null);
  const [orderPlacedId, setOrderPlacedId] = useState<string | null>(null);
  const [staffSessionConfirmed, setStaffSessionConfirmed] = useState(false);

  // Interactive 3D Preview & Customization Modal state
  const [previewDish, setPreviewDish] = useState<MenuItem | null>(null);
  const [modalSpice, setModalSpice] = useState<SpiceLevel>('Medium');
  const [modalAddonIds, setModalAddonIds] = useState<string[]>([]);
  const [modalNotes, setModalNotes] = useState('');
  const [modalQty, setModalQty] = useState(1);
  const [voiceActive, setVoiceActive] = useState(false);
  const [lastVoiceTranscript, setLastVoiceTranscript] = useState<string | null>(null);

  const tableKey = resolution.ok
    ? `${resolution.restaurant.id}:${resolution.table.id}`
    : 'unassigned';
  const storedQrCart = getQrCart(tableKey);

  // Hydrate CustomizedCartLine from persistent DraftFoodLine store
  const cartLines = useMemo<CustomizedCartLine[]>(() => {
    return storedQrCart.items
      .map((line) => {
        const dish = DEMO_MENU_ITEMS.find((d) => d.id === line.dishId) ?? DEMO_MENU_ITEMS[0];
        const meta = getDishDetails(dish);
        const addonLabels = (line.customizations ?? '').split(',').filter(Boolean);
        const addons = meta.addons.filter((a) => addonLabels.includes(a.label));
        return {
          lineKey: line.lineKey,
          dish,
          qty: line.quantity,
          spiceLevel: line.spiceLevel ?? meta.defaultSpice,
          addons,
          specialInstructions: '',
          unitTotalInr: line.unitPriceInr,
        };
      })
      .filter((l) => l.qty > 0);
  }, [storedQrCart.items]);

  const setCartLines = (updater: (prev: CustomizedCartLine[]) => CustomizedCartLine[]) => {
    const nextLines = updater(cartLines);
    const serialized: DraftFoodLine[] = nextLines.map((l) => ({
      lineKey: l.lineKey,
      dishId: l.dish.id,
      name:
        l.addons.length > 0
          ? `${l.dish.name} (+${l.addons.map((a) => a.label).join(', ')})`
          : l.dish.name,
      unitPriceInr: l.unitTotalInr,
      quantity: l.qty,
      dietary: l.dish.dietary,
      thumbnailUrl: l.dish.image_url ?? undefined,
      spiceLevel: l.spiceLevel,
      customizations: l.addons.map((a) => a.label).join(','),
    }));
    setQrCartItems(tableKey, serialized);
  };

  const chefPairings = useMemo(
    () => [
      {
        id: 'combo-royal',
        title: 'Royal Mewari Heritage Duo',
        subtitle: 'Dal Bukhara + Truffle Kulcha · Ideal for 2',
        dishIds: ['dish-dal-bukhara', 'dish-truffle-kulcha'],
        savingsLabel: 'Chef’s Most Paired',
      },
      {
        id: 'combo-feast',
        title: 'Smoked Kebab & Saffron Biryani',
        subtitle: 'Galouti Kebab + Royal Saffron Biryani',
        dishIds: ['dish-galouti-kebab', 'dish-saffron-biryani'],
        savingsLabel: 'Evening Signature',
      },
    ],
    []
  );

  const visibleItems = useMemo(() => {
    const source = demoAllowed ? DEMO_MENU_ITEMS : liveMenuItemsList;
    return source.filter((item) => {
      if (activeCategory !== 'all' && item.category_id !== activeCategory) return false;
      if (dietaryFilter !== 'all' && item.dietary !== dietaryFilter) return false;
      return true;
    });
  }, [activeCategory, demoAllowed, dietaryFilter, liveMenuItemsList]);

  const dishQtyMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const line of cartLines) {
      map[line.dish.id] = (map[line.dish.id] ?? 0) + line.qty;
    }
    return map;
  }, [cartLines]);

  const totalCount = cartLines.reduce((sum, l) => sum + l.qty, 0);
  const subtotalInr = cartLines.reduce((sum, l) => sum + l.unitTotalInr * l.qty, 0);
  const gstInr = Math.round(subtotalInr * 0.05);
  const grandTotal = subtotalInr + gstInr;

  const openDishPreview = (dish: MenuItem) => {
    const meta = getDishDetails(dish);
    setPreviewDish(dish);
    setModalSpice(meta.defaultSpice);
    setModalAddonIds([]);
    setModalNotes('');
    setModalQty(1);
  };

  const addQuickLine = (dish: MenuItem, delta: number) => {
    const meta = getDishDetails(dish);
    const baseKey = `${dish.id}|${meta.defaultSpice}||`;
    const unitPrice = Math.round(dish.price_cents / 100);

    setCartLines((prev) => {
      const idx = prev.findIndex((l) => l.lineKey === baseKey || l.dish.id === dish.id);
      if (idx === -1) {
        if (delta <= 0) return prev;
        return [
          ...prev,
          {
            lineKey: baseKey,
            dish,
            qty: delta,
            spiceLevel: meta.defaultSpice,
            addons: [],
            specialInstructions: '',
            unitTotalInr: unitPrice,
          },
        ];
      }
      const nextQty = prev[idx].qty + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== idx);
      }
      return prev.map((l, i) => (i === idx ? { ...l, qty: nextQty } : l));
    });
  };

  const applyVoiceCommand = (spokenText: string) => {
    setLastVoiceTranscript(spokenText);
    const lower = spokenText.toLowerCase();
    const menuPool = liveMenuItemsList.length > 0 ? liveMenuItemsList : DEMO_MENU_ITEMS;
    const matched =
      menuPool.find((item) =>
        item.name
          .toLowerCase()
          .split(/\s+/)
          .some((word) => word.length > 3 && lower.includes(word))
      ) ?? menuPool[0];
    if (!matched) return;
    const qtyMatch = lower.match(/\b([1-6])\b/);
    const qty = qtyMatch ? Number(qtyMatch[1]) : 1;
    addQuickLine(matched, qty);
    toast({
      title: `Voice Order Added: ${qty} × ${matched.name}`,
      description: `Heard: “${spokenText}”`,
      variant: 'success',
    });
  };

  const handleVoiceOrdering = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => any }).webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceActive(true);
      window.setTimeout(() => {
        setVoiceActive(false);
        applyVoiceCommand('Add 1 Dal Bukhara');
      }, 450);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      setVoiceActive(true);
      rec.onresult = (event: { results?: ArrayLike<ArrayLike<{ transcript?: string }>> }) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        setVoiceActive(false);
        applyVoiceCommand(transcript || 'Add 1 Dal Bukhara');
      };
      rec.onerror = () => {
        setVoiceActive(false);
        applyVoiceCommand('Add 1 Dal Bukhara');
      };
      rec.onend = () => setVoiceActive(false);
      rec.start();
    } catch {
      setVoiceActive(false);
      applyVoiceCommand('Add 1 Dal Bukhara');
    }
  };

  const addChefCombo = (dishIds: string[], comboTitle: string) => {
    const menuPool = liveMenuItemsList.length > 0 ? liveMenuItemsList : DEMO_MENU_ITEMS;
    const matched = menuPool.filter((d) => dishIds.includes(d.id));
    const list = matched.length > 0 ? matched : menuPool.slice(0, 2);
    list.forEach((dish) => addQuickLine(dish, 1));
    toast({
      title: `Added ${comboTitle}`,
      description: `${list.map((d) => d.name).join(' + ')} added to table order.`,
      variant: 'success',
    });
  };

  const addCustomizedFromModal = () => {
    if (!previewDish) return;
    const meta = getDishDetails(previewDish);
    const chosenAddons = meta.addons.filter((a) => modalAddonIds.includes(a.id));
    const addonTotal = chosenAddons.reduce((s, a) => s + a.priceInr, 0);
    const unitTotalInr = Math.round(previewDish.price_cents / 100) + addonTotal;
    const sortedAddonIds = chosenAddons.map((a) => a.id).sort().join(',');
    const trimmedNotes = modalNotes.trim();
    const lineKey = `${previewDish.id}|${modalSpice}|${sortedAddonIds}|${trimmedNotes}`;

    setCartLines((prev) => {
      const existing = prev.find((l) => l.lineKey === lineKey);
      if (existing) {
        return prev.map((l) => (l.lineKey === lineKey ? { ...l, qty: l.qty + modalQty } : l));
      }
      return [
        ...prev,
        {
          lineKey,
          dish: previewDish,
          qty: modalQty,
          spiceLevel: modalSpice,
          addons: chosenAddons,
          specialInstructions: trimmedNotes,
          unitTotalInr,
        },
      ];
    });

    toast({
      title: `${previewDish.name} added`,
      description: `${modalQty} × ${formatINR(unitTotalInr)} · ${modalSpice} spice`,
      variant: 'success',
    });
    setPreviewDish(null);
  };

  const updateCartLineQty = (lineKey: string, delta: number) => {
    setCartLines((prev) =>
      prev
        .map((l) => (l.lineKey === lineKey ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0)
    );
  };

  if (isBareMenuDirectory) {
    return (
      <div className="min-h-screen bg-[var(--role-bg)] text-[var(--role-text)] flex items-center justify-center p-4 sm:p-8">
        <GlassCard variant="strong" className="w-full max-w-2xl p-7 sm:p-9 space-y-6">
          <div className="flex items-center justify-between gap-3">
            <RestoraLogo size="md" />
            <Link
              to="/"
              className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
            >
              ← Back to Home
            </Link>
          </div>
          <div className="space-y-1.5">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              Contactless Table Dining
            </p>
            <h1 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Open a Table QR Digital Menu
            </h1>
            <p className="text-xs text-[var(--role-text-muted)]">
              Scan a RESTORA table QR tent at your table or enter its table token below to view that table&apos;s live menu.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const t = manualTokenInput.trim();
              if (!t) return;
              navigate(`/menu/${encodeURIComponent(t)}`);
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={manualTokenInput}
              onChange={(e) => setManualTokenInput(e.target.value)}
              placeholder="Enter table QR token (e.g. from your table tent)..."
              className="flex-1 rounded-2xl border border-[#6F4E37]/20 bg-white/80 dark:bg-white/10 px-4 py-2.5 text-sm focus:border-[#6F4E37] focus:outline-none"
            />
            <CrystalPrimaryButton type="submit">Open Menu</CrystalPrimaryButton>
          </form>

          {qrRecords.filter((r) => r.status === 'active').length > 0 ? (
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                Active Table QRs ({qrRecords.filter((r) => r.status === 'active').length})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto">
                {qrRecords
                  .filter((r) => r.status === 'active')
                  .slice(0, 8)
                  .map((rec) => (
                    <Link
                      key={rec.id}
                      to={`/menu/${rec.restaurantId}/${rec.tableId}?token=${encodeURIComponent(rec.token)}`}
                      className="p-3 rounded-2xl border border-[#6F4E37]/15 bg-white/60 dark:bg-white/6 hover:border-[#6F4E37]/40 transition-colors"
                    >
                      <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                        {rec.restaurantName}
                      </p>
                      <p className="text-[11px] text-[var(--role-text-muted)]">
                        Table {rec.tableNumber} · {rec.section}
                      </p>
                    </Link>
                  ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl p-4 bg-[#E6E0F0]/55 dark:bg-white/5 text-xs text-[var(--role-text-muted)] flex flex-wrap items-center justify-between gap-3">
              <span>No active table QR tokens published yet. Browse restaurants to reserve or view menus.</span>
              <Link to="/restaurants" className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline">
                Browse Restaurants →
              </Link>
            </div>
          )}
        </GlassCard>
      </div>
    );
  }

  if (!resolution.ok) {
    return (
      <div
        data-testid="qr-error-page"
        className="min-h-screen bg-[var(--role-bg)] text-[var(--role-text)] flex items-center justify-center p-4 sm:p-8"
      >
        <GlassCard variant="strong" className="w-full max-w-lg p-7 sm:p-9 text-center space-y-5">
          <div className="flex justify-center">
            <RestoraLogo size="md" />
          </div>
          <div className="mx-auto h-14 w-14 rounded-2xl bg-red-500/12 border border-red-500/25 flex items-center justify-center">
            <ShieldAlert className="h-7 w-7 text-[#DC2626]" />
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              QR Validation Error · {resolution.reason.replace(/_/g, ' ')}
            </p>
            <h1 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              {resolution.title}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--role-text-muted)] leading-relaxed">
              {resolution.message}
            </p>
            {(resolution.restaurantName || resolution.tableNumber) && (
              <p className="text-xs font-semibold text-[#6F4E37] dark:text-[#E6E0F0] pt-1">
                {resolution.restaurantName}
                {resolution.tableNumber ? ` · Table ${resolution.tableNumber}` : ''}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/restaurants"
              className="h-10 px-5 rounded-2xl crystal-mocha-surface text-xs font-bold text-white inline-flex items-center justify-center"
            >
              Explore Active Restaurants
            </Link>
            <Link
              to="/"
              className="h-10 px-5 rounded-2xl crystal-glass text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0] inline-flex items-center justify-center"
            >
              RESTORA Home
            </Link>
          </div>
        </GlassCard>
      </div>
    );
  }

  const { restaurant, table, record, activeReservation } = resolution;
  const hasValidTableSession = Boolean(activeReservation) || staffSessionConfirmed;
  const currentQrUrl = `${location.pathname}${location.search}`;
  const tableOrders = orders.filter(
    (o) => o.restaurantId === restaurant.id && o.tableNumber === table.tableNumber
  );

  const triggerService = async (
    type: 'call_waiter' | 'request_water' | 'request_bill' | 'request_assistance',
    label: string
  ) => {
    if (!demoAllowed && isUuid(restaurant.id) && isSupabaseConfigured && supabase) {
      const qrSvc = createQrMenuService(supabase);
      const { error } = await qrSvc.submitServiceRequest({
        token: resolvedToken ?? record.token,
        requestType: type,
        notes: `${label} requested via Table ${table.tableNumber} QR`,
      });
      if (error) {
        toast({ title: 'Could not send request', description: error, variant: 'error' });
        return;
      }
      toast({
        title: `${label} sent to floor team`,
        description: `${restaurant.name} · Table ${table.tableNumber}`,
        variant: 'success',
      });
      return;
    }
    sendAssistanceRequest({
      type,
      label,
      reservationId: activeReservation?.id ?? `res-qr-${table.tableNumber}`,
      restaurantName: restaurant.name,
      tableNumber: table.tableNumber,
      section: table.section,
      assignedStaffName: table.assignedWaiter,
    });
    toast({
      title: `${label} sent to ${table.assignedWaiter}`,
      description: `${restaurant.name} · Table ${table.tableNumber} (${table.section})`,
      variant: 'success',
    });
  };

  const handleSubmitOrder = async () => {
    if (cartLines.length === 0) return;
    if (!isAuthenticated) {
      toast({
        title: 'Sign in required to submit order',
        description: 'Your QR table cart is saved and will resume right after sign-in.',
        variant: 'info',
      });
      navigate(`/login?next=${encodeURIComponent(currentQrUrl)}`);
      return;
    }

    if (!demoAllowed && isUuid(restaurant.id) && isSupabaseConfigured && supabase) {
      const qrSvc = createQrMenuService(supabase);
      const { data: liveOrder, error: ordErr } = await qrSvc.submitQrOrder({
        token: resolvedToken ?? record.token,
        guestName: activeReservation?.guestName ?? profile?.full_name ?? 'RESTORA Table Guest',
        items: cartLines.map((line) => ({
          menu_item_id: line.dish.id,
          quantity: line.qty,
          notes: [`Spice: ${line.spiceLevel}`, line.specialInstructions].filter(Boolean).join(' · '),
        })),
      });
      if (ordErr || !liveOrder) {
        toast({
          title: 'Order could not be placed in Supabase',
          description: ordErr ?? 'Please ask your floor staff to confirm your active table session.',
          variant: 'error',
        });
        return;
      }
      setOrderPlacedCode(liveOrder.order_number);
      setOrderPlacedId(liveOrder.order_id);
      clearQrCart(tableKey);
      toast({
        title: `Order ${liveOrder.order_number} Saved`,
        description: 'Transmitted live to Staff Portal & Kitchen Display System via Supabase Realtime.',
        variant: 'success',
      });
      return;
    }

    const created = placeFoodOrder({
      reservationId: activeReservation?.id ?? `res-qr-${restaurant.id}-${table.tableNumber}`,
      bookingCode: activeReservation?.bookingCode ?? `QR-${table.tableNumber}`,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      restaurantCoverUrl: restaurant.cover_image_url ?? undefined,
      tableNumber: table.tableNumber,
      section: table.section,
      customerName:
        activeReservation?.guestName ?? profile?.full_name ?? 'RESTORA Table Guest',
      guestCount: activeReservation?.partySize ?? table.capacity,
      items: cartLines.map((line) => ({
        dishId: line.dish.id,
        name:
          line.addons.length > 0
            ? `${line.dish.name} (+${line.addons.map((a) => a.label).join(', ')})`
            : line.dish.name,
        quantity: line.qty,
        unitPriceInr: line.unitTotalInr,
        dietary: line.dish.dietary,
        notes: [
          `Spice: ${line.spiceLevel}`,
          line.specialInstructions ? line.specialInstructions : null,
        ]
          .filter(Boolean)
          .join(' · '),
        thumbnailUrl: line.dish.image_url ?? undefined,
      })),
    });
    setOrderPlacedCode(created.orderNumber);
    setOrderPlacedId(created.id);
    clearQrCart(tableKey);
    toast({
      title: `Order ${created.orderNumber} Placed`,
      description:
        'Sent to Staff Portal & Kitchen Display System (KDS) for this table.',
      variant: 'success',
    });
  };

  const activeModalMeta = previewDish ? getDishDetails(previewDish) : null;
  const activeModalAddonTotal = activeModalMeta
    ? activeModalMeta.addons
        .filter((a) => modalAddonIds.includes(a.id))
        .reduce((s, a) => s + a.priceInr, 0)
    : 0;
  const activeModalLineTotal = previewDish
    ? (Math.round(previewDish.price_cents / 100) + activeModalAddonTotal) * modalQty
    : 0;

  return (
    <div className="min-h-screen bg-[var(--role-bg)] text-[var(--role-text)] pb-28">
      {/* Top Mobile Glass Header */}
      <header className="sticky top-0 z-30 crystal-glass-strong border-b border-[#6F4E37]/12 dark:border-white/10 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={`/restaurant/${restaurant.id}`}
              aria-label={`Back to ${restaurant.name}`}
              className="h-9 w-9 rounded-xl crystal-glass inline-flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
            </Link>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] truncate">
                {restaurant.name} · {record.branchName}
              </p>
              <h1 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                Table {table.tableNumber} · Digital Menu
              </h1>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0] shrink-0">
            {table.section}
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pt-5 space-y-5">
        {/* Editorial Restaurant Photography Banner */}
        <div className="relative rounded-3xl overflow-hidden border border-white/25 shadow-lg">
          <img
            src={restaurant.cover_image_url ?? DEMO_INDIAN_RESTAURANTS[0].cover_image_url ?? ''}
            alt={restaurant.name}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1E130D]/92 via-[#241811]/72 to-[#241811]/55" />
          <div className="relative z-10 p-5 sm:p-6 text-[#F7F6F4] space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <RestoraLogo size="sm" light />
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-[#E6E0F0]">
                <QrCode className="h-3.5 w-3.5" />
                <span>{formatRestoraTableIdentifier(restaurant.name, table.tableNumber)}</span>
              </span>
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                {restaurant.name}
              </h2>
              <p className="text-xs text-[#E5E4E2]/90 leading-relaxed mt-0.5 max-w-2xl">
                {restaurant.cuisine} · {restaurant.neighborhood || restaurant.city} · Seated at{' '}
                <strong>
                  Table {table.tableNumber} ({table.section})
                </strong>{' '}
                · Hosted by {table.assignedWaiter}.
              </p>
            </div>

            {/* One-tap Table Service + Voice Ordering Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 max-w-xl">
              <button
                type="button"
                onClick={() => triggerService('call_waiter', 'Call Waiter')}
                className="h-10 rounded-xl bg-white/16 hover:bg-white/25 backdrop-blur-md border border-white/25 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>Waiter</span>
              </button>
              <button
                type="button"
                onClick={() => triggerService('request_water', 'Water Request')}
                className="h-10 rounded-xl bg-white/16 hover:bg-white/25 backdrop-blur-md border border-white/25 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Droplets className="h-3.5 w-3.5" />
                <span>Water</span>
              </button>
              <button
                type="button"
                onClick={() => triggerService('request_bill', 'Bill Request')}
                className="h-10 rounded-xl bg-white/16 hover:bg-white/25 backdrop-blur-md border border-white/25 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Receipt className="h-3.5 w-3.5" />
                <span>Bill</span>
              </button>
              <button
                type="button"
                data-testid="qr-voice-order-btn"
                onClick={handleVoiceOrdering}
                className={`h-10 rounded-xl backdrop-blur-md border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  voiceActive
                    ? 'bg-[#6F4E37] border-white text-white animate-pulse'
                    : 'bg-white/22 hover:bg-white/30 border-white/35 text-white'
                }`}
              >
                {voiceActive ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                <span>{voiceActive ? 'Listening...' : 'Voice Order'}</span>
              </button>
            </div>
            {lastVoiceTranscript && (
              <p className="text-[11px] text-[#E6E0F0] font-semibold">
                Voice command recognized (demo): “{lastVoiceTranscript}”
              </p>
            )}
          </div>
        </div>

        {/* Table Session & Booking Connection Banner */}
        <GlassCard variant="strong" className="p-4 sm:p-5 space-y-3">
          {activeReservation ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <CalendarCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-300 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    Active Table Reservation Linked · {activeReservation.bookingCode}
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    {activeReservation.guestName} · {activeReservation.partySize} guests ·{' '}
                    {activeReservation.date} at {activeReservation.time}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                Table Session Verified
              </span>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Info className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
                <div className="text-xs">
                  <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {staffSessionConfirmed
                      ? 'Walk-In Table Session Requested (Demo)'
                      : 'Menu Browsing Mode — No Active Reservation Linked'}
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)] mt-0.5">
                    Explore the full menu and add items freely. Submitting a table order requires a
                    valid table session or staff confirmation.
                  </p>
                </div>
              </div>
              {!staffSessionConfirmed && (
                <CrystalSecondaryButton
                  size="sm"
                  onClick={() => {
                    setStaffSessionConfirmed(true);
                    triggerService(
                      'request_assistance',
                      'Table Session Activation Request'
                    );
                  }}
                >
                  Request Staff Table Session
                </CrystalSecondaryButton>
              )}
            </div>
          )}

          {/* Restaurant Hours, Contact & Policy Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-[#6F4E37]/12 dark:border-white/10 text-[11px] text-[var(--role-text-muted)]">
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
              <span className="truncate">{restaurant.address}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
              <span>{restaurant.phone || '+91 22 4890 2200'} · Daily 12:00 – 23:30</span>
            </p>
            <p className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
              <span>5% GST · Allergen &amp; dietary notes supported</span>
            </p>
          </div>
        </GlassCard>

        {/* Live Orders for this Table */}
        {tableOrders.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              Live Order Tracking · Table {table.tableNumber}
            </p>
            {tableOrders.slice(0, 2).map((ord) => (
              <OrderProgressCard key={ord.id} order={ord} />
            ))}
          </div>
        )}

        {/* Chef Recommended Combinations & Pairings */}
        <GlassCard variant="strong" className="p-4 space-y-3" data-testid="chef-pairings-strip">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Recommended Chef Combinations
            </p>
            <span className="text-[10px] font-semibold text-[var(--role-text-muted)]">
              1-Tap Table Pairings
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {chefPairings.map((combo) => (
              <div
                key={combo.id}
                className="p-3.5 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/10 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase tracking-wider bg-[#E6E0F0]/85 dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0]">
                    {combo.savingsLabel}
                  </span>
                  <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1 truncate">
                    {combo.title}
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)] truncate">
                    {combo.subtitle}
                  </p>
                </div>
                <CrystalPrimaryButton
                  size="sm"
                  onClick={() => addChefCombo(combo.dishIds, combo.title)}
                >
                  Add Duo
                </CrystalPrimaryButton>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Animated Liquid Crystal Category Tabs */}
        <LiquidGlassTabs
          activeId={activeCategory}
          onChange={setActiveCategory}
          layoutGroupId="qr-menu-categories"
          size="sm"
          className="w-full"
          tabs={[
            { id: 'all', label: 'All Dishes' },
            ...DEMO_MENU_CATEGORIES.map((cat) => ({
              id: cat.id,
              label: cat.name,
            })),
          ]}
        />

        {/* Dietary Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'veg', label: 'Vegetarian' },
              { id: 'vegan', label: 'Plant-Based' },
              { id: 'non_veg', label: 'Non-Veg' },
            ] as const
          ).map((d) => (
            <LiquidGlassSelectionChip
              key={d.id}
              label={d.label}
              selected={dietaryFilter === d.id}
              onClick={() => setDietaryFilter(d.id)}
            />
          ))}
        </div>

        {/* Interactive 3D Perspective Dish Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 [perspective:1200px]">
          {visibleItems.map((dish) => {
            const qty = dishQtyMap[dish.id] ?? 0;
            const meta = getDishDetails(dish);
            return (
              <motion.div
                key={dish.id}
                whileHover={
                  prefersReduced
                    ? undefined
                    : { y: -5, rotateX: 2.2, rotateY: -2.2, scale: 1.01 }
                }
                transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                className="[transform-style:preserve-3d]"
              >
                <GlassCard
                  variant="strong"
                  className="overflow-hidden h-full flex flex-col group transition-shadow hover:shadow-[0_24px_48px_rgba(44,30,21,0.18)]"
                >
                  {/* Large Visual Dish Header */}
                  <button
                    type="button"
                    data-testid={`dish-preview-btn-${dish.id}`}
                    onClick={() => openDishPreview(dish)}
                    className="relative h-48 w-full overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6F4E37]"
                  >
                    {dish.image_url ? (
                      <img
                        src={dish.image_url}
                        alt={dish.name}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-108"
                      />
                    ) : (
                      <div className="h-full w-full bg-[#E6E0F0] flex items-center justify-center">
                        <Utensils className="h-8 w-8 text-[#6F4E37]" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1E130D]/80 via-transparent to-black/25" />

                    {/* Top Floating Glass Chips */}
                    <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/85 dark:bg-[#1E1714]/85 text-[#4A3323] dark:text-[#E6E0F0] backdrop-blur-md">
                        {dish.dietary === 'veg'
                          ? 'Vegetarian'
                          : dish.dietary === 'vegan'
                          ? 'Plant-Based'
                          : 'Non-Veg'}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-[#2C1E15]/80 text-[#F4F1F8] backdrop-blur-md tabular-nums">
                        <Star className="h-3 w-3 fill-[#E6E0F0] text-[#E6E0F0]" />
                        {meta.rating.toFixed(1)}
                      </span>
                    </div>

                    {/* Bottom Visual Meta Bar */}
                    <div className="absolute bottom-3 inset-x-3 flex items-center justify-between text-[11px] text-white font-semibold">
                      <span className="inline-flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#E6E0F0]" />
                          {meta.prepMinutes} min
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Flame className="h-3.5 w-3.5 text-[#E6E0F0]" />
                          {meta.defaultSpice}
                        </span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-[10px] font-bold">
                        Inspect &amp; Customize
                      </span>
                    </div>
                  </button>

                  {/* Dish Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] leading-snug">
                          {dish.name}
                        </h2>
                        <span className="text-base font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums shrink-0">
                          {formatINR(dish.price_cents / 100)}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--role-text-muted)] line-clamp-2 mt-1 leading-relaxed">
                        {dish.description}
                      </p>

                      {dish.allergens && dish.allergens.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                            <AlertTriangle className="h-3 w-3" />
                            Allergens:
                          </span>
                          {dish.allergens.map((al) => (
                            <span
                              key={al}
                              className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-[#E6E0F0]/75 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0] capitalize"
                            >
                              {al}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => openDishPreview(dish)}
                        className="text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                      >
                        Customize Dish
                      </button>

                      {qty === 0 ? (
                        <CrystalPrimaryButton
                          size="sm"
                          disabled={!dish.is_available}
                          onClick={() => addQuickLine(dish, 1)}
                          leftIcon={<Plus className="h-3.5 w-3.5" />}
                        >
                          {dish.is_available ? 'Add to Order' : 'Sold Out'}
                        </CrystalPrimaryButton>
                      ) : (
                        <div className="inline-flex items-center gap-2 rounded-xl crystal-glass px-2 py-1">
                          <button
                            type="button"
                            onClick={() => addQuickLine(dish, -1)}
                            aria-label={`Remove one ${dish.name}`}
                            className="h-7 w-7 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 inline-flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="text-xs font-extrabold w-5 text-center tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => addQuickLine(dish, 1)}
                            aria-label={`Add one more ${dish.name}`}
                            className="h-7 w-7 rounded-lg crystal-mocha-surface text-white inline-flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      </main>

      {/* Floating Cart Bar */}
      {totalCount > 0 && (
        <div className="fixed bottom-4 inset-x-4 z-40">
          <div className="max-w-4xl mx-auto">
            <button
              type="button"
              data-testid="qr-review-order-btn"
              onClick={() => {
                setOrderPlacedCode(null);
                setCartOpen(true);
              }}
              className="w-full crystal-mocha-surface btn-shine rounded-2xl px-5 py-3.5 text-white flex items-center justify-between shadow-2xl border border-white/25 cursor-pointer active:scale-[0.99] transition-transform"
            >
              <span className="inline-flex items-center gap-2 text-sm font-extrabold">
                <ShoppingBag className="h-4 w-4" />
                <span>
                  {totalCount} {totalCount === 1 ? 'item' : 'items'} in order
                </span>
              </span>
              <span className="text-sm font-extrabold tabular-nums">
                Review Order · {formatINR(grandTotal)}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Interactive Food Preview & Customization Modal */}
      <GlassModal
        open={Boolean(previewDish)}
        onClose={() => setPreviewDish(null)}
        title={previewDish?.name ?? 'Dish Preview'}
        subtitle={
          previewDish && activeModalMeta
            ? `${activeModalMeta.prepMinutes} min prep · ★ ${activeModalMeta.rating.toFixed(1)} guest rating`
            : undefined
        }
        maxWidthClass="max-w-xl"
      >
        {previewDish && activeModalMeta && (
          <div className="space-y-4">
            {/* Large Visual Preview */}
            <div className="relative h-52 rounded-2xl overflow-hidden border border-[#6F4E37]/15 dark:border-white/12">
              {previewDish.image_url && (
                <img
                  src={previewDish.image_url}
                  alt={previewDish.name}
                  className="h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#1E130D]/75 via-transparent to-transparent" />
              <div className="absolute bottom-3 inset-x-3 flex items-end justify-between text-white">
                <span className="px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-[11px] font-bold">
                  {previewDish.dietary === 'veg'
                    ? 'Vegetarian'
                    : previewDish.dietary === 'vegan'
                    ? 'Plant-Based'
                    : 'Non-Vegetarian'}
                </span>
                <span className="text-lg font-extrabold tabular-nums">
                  {formatINR(previewDish.price_cents / 100)}
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[var(--role-text-muted)] leading-relaxed">
              {previewDish.description}
            </p>

            {/* Key Ingredients & Allergens */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] mb-1.5">
                  Key Ingredients
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {activeModalMeta.ingredients.map((ing) => (
                    <span
                      key={ing}
                      className="px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-white/80 dark:bg-white/10 text-[#2C1E15] dark:text-[#F4F1F8]"
                    >
                      {ing}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] mb-1.5">
                  Allergen Notice
                </p>
                {previewDish.allergens && previewDish.allergens.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {previewDish.allergens.map((al) => (
                      <span
                        key={al}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-[#6F4E37]/15 dark:bg-[#6F4E37]/35 text-[#4A3323] dark:text-[#F4F1F8] capitalize"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        {al}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--role-text-muted)]">
                    No major listed allergens. Confirm sensitivities with your host.
                  </p>
                )}
              </div>
            </div>

            {/* Spice Level Selector */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                Spice Preference
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['Mild', 'Medium', 'Fiery'] as SpiceLevel[]).map((level) => {
                  const active = modalSpice === level;
                  return (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setModalSpice(level)}
                      className={`h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 border transition cursor-pointer ${
                        active
                          ? 'crystal-mocha-surface text-white border-transparent shadow-md'
                          : 'bg-white/75 dark:bg-white/6 border-[#6F4E37]/15 dark:border-white/12 text-[#2C1E15] dark:text-[#F4F1F8]'
                      }`}
                    >
                      <Flame className="h-3.5 w-3.5" />
                      {level}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Add-ons & Pairings */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                Chef Customizations &amp; Pairings
              </p>
              <div className="space-y-1.5">
                {activeModalMeta.addons.map((addon) => {
                  const checked = modalAddonIds.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() =>
                        setModalAddonIds((prev) =>
                          prev.includes(addon.id)
                            ? prev.filter((id) => id !== addon.id)
                            : [...prev, addon.id]
                        )
                      }
                      className={`w-full px-3.5 py-2.5 rounded-xl border flex items-center justify-between text-xs font-semibold transition cursor-pointer ${
                        checked
                          ? 'bg-[#6F4E37]/12 dark:bg-[#6F4E37]/30 border-[#6F4E37]/45 text-[#2C1E15] dark:text-white'
                          : 'bg-white/70 dark:bg-white/5 border-[#6F4E37]/14 dark:border-white/10 text-[#2C1E15] dark:text-[#F4F1F8]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          className={`h-4 w-4 rounded-md border inline-flex items-center justify-center ${
                            checked
                              ? 'bg-[#6F4E37] border-[#6F4E37] text-white'
                              : 'border-[#6F4E37]/35 dark:border-white/25'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        {addon.label}
                      </span>
                      <span className="font-extrabold tabular-nums text-[#6F4E37] dark:text-[#E6E0F0]">
                        {addon.priceInr > 0 ? `+${formatINR(addon.priceInr)}` : 'Complimentary'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Special Instructions */}
            <div className="space-y-1.5">
              <label
                htmlFor="dish-special-notes"
                className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]"
              >
                Special Kitchen Instructions
              </label>
              <textarea
                id="dish-special-notes"
                rows={2}
                value={modalNotes}
                onChange={(e) => setModalNotes(e.target.value)}
                placeholder="e.g., Less butter, serve starter with main course..."
                className="w-full rounded-xl bg-white/85 dark:bg-white/6 border border-[#6F4E37]/18 dark:border-white/14 px-3.5 py-2 text-xs text-[#2C1E15] dark:text-[#F4F1F8] placeholder:text-[var(--role-text-muted)] focus:outline-none focus:ring-2 focus:ring-[#6F4E37]/40"
              />
            </div>

            {/* Quantity & Add Action */}
            <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#6F4E37]/12 dark:border-white/10">
              <div className="inline-flex items-center gap-2 rounded-xl crystal-glass px-2.5 py-1.5">
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="h-8 w-8 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 inline-flex items-center justify-center cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-extrabold tabular-nums">
                  {modalQty}
                </span>
                <button
                  type="button"
                  onClick={() => setModalQty((q) => Math.min(12, q + 1))}
                  aria-label="Increase quantity"
                  className="h-8 w-8 rounded-lg crystal-mocha-surface text-white inline-flex items-center justify-center cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <CrystalPrimaryButton
                data-testid="modal-add-customized-btn"
                onClick={addCustomizedFromModal}
                disabled={!previewDish.is_available}
                className="flex-1"
              >
                Add to Order · {formatINR(activeModalLineTotal)}
              </CrystalPrimaryButton>
            </div>
          </div>
        )}
      </GlassModal>

      {/* Order Summary Modal */}
      <GlassModal
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        title={
          orderPlacedCode
            ? 'Order Sent to Kitchen (Demo)'
            : `Table ${table.tableNumber} Order`
        }
        subtitle={`${restaurant.name} · ${record.branchName}`}
      >
        {orderPlacedCode ? (
          <div className="space-y-4 text-center py-4">
            <CheckCircle2 className="h-12 w-12 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
            <p className="font-mono text-lg font-extrabold">{orderPlacedCode}</p>
            <p className="text-xs text-[var(--role-text-muted)]">
              Your customized order has been placed in the frontend simulation for Table{' '}
              {table.tableNumber}. Track simulated kitchen stages in My Bookings.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <CrystalPrimaryButton
                onClick={() => {
                  setCartOpen(false);
                  navigate(orderPlacedId ? `/checkout/${orderPlacedId}` : '/checkout');
                }}
              >
                Proceed to Pay (Demo)
              </CrystalPrimaryButton>
              <CrystalSecondaryButton
                onClick={() => {
                  setCartOpen(false);
                  navigate('/my-bookings');
                }}
              >
                Track in My Bookings
              </CrystalSecondaryButton>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <ul className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {cartLines.map((line) => (
                <li
                  key={line.lineKey}
                  className="flex items-start justify-between gap-2 text-xs pb-2.5 border-b border-[#6F4E37]/10 dark:border-white/10"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      {line.dish.name}
                    </p>
                    <p className="text-[11px] text-[var(--role-text-muted)]">
                      Spice: {line.spiceLevel}
                      {line.addons.length > 0
                        ? ` · +${line.addons.map((a) => a.label).join(', ')}`
                        : ''}
                    </p>
                    {line.specialInstructions && (
                      <p className="text-[10px] italic text-[#6F4E37] dark:text-[#E6E0F0]">
                        Note: {line.specialInstructions}
                      </p>
                    )}
                    <div className="inline-flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => updateCartLineQty(line.lineKey, -1)}
                        className="h-6 w-6 rounded-md bg-[#E6E0F0]/80 dark:bg-white/10 inline-flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="font-extrabold tabular-nums">{line.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateCartLineQty(line.lineKey, 1)}
                        className="h-6 w-6 rounded-md crystal-mocha-surface text-white inline-flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <span className="font-extrabold tabular-nums shrink-0">
                    {formatINR(line.unitTotalInr * line.qty)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-1 text-xs pt-1">
              <div className="flex justify-between text-[var(--role-text-muted)]">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatINR(subtotalInr)}</span>
              </div>
              <div className="flex justify-between text-[var(--role-text-muted)]">
                <span>GST (5%)</span>
                <span className="tabular-nums">{formatINR(gstInr)}</span>
              </div>
              <div className="flex justify-between text-sm font-extrabold pt-2 border-t border-[#6F4E37]/12 dark:border-white/10">
                <span>Estimated Total</span>
                <span className="tabular-nums">{formatINR(grandTotal)}</span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              {!hasValidTableSession && (
                <p className="text-[11px] rounded-xl p-2.5 bg-amber-500/12 text-amber-800 dark:text-amber-200 border border-amber-500/25">
                  Note: No active reservation is linked to Table {table.tableNumber}. Request staff
                  table confirmation or sign in to submit this demo order.
                </p>
              )}

              {!isAuthenticated ? (
                <div className="rounded-2xl p-3.5 bg-[#E6E0F0]/70 dark:bg-white/8 border border-[#6F4E37]/20 space-y-2.5">
                  <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                    <span>Sign in required to submit order</span>
                  </p>
                  <p className="text-[11px] text-[var(--role-text-muted)]">
                    Your {totalCount} selected item(s) for Table {table.tableNumber} are saved and
                    will stay in your cart after sign-in.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Link
                      to={`/login?next=${encodeURIComponent(currentQrUrl)}`}
                      className="h-9 px-3 rounded-2xl crystal-mocha-surface text-xs font-bold text-white inline-flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Sign In</span>
                    </Link>
                    <Link
                      to={`/register?next=${encodeURIComponent(currentQrUrl)}`}
                      className="h-9 px-3 rounded-2xl crystal-glass text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0] inline-flex items-center justify-center gap-1.5"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>Register</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <CrystalSecondaryButton onClick={() => setCartOpen(false)}>
                    Add More
                  </CrystalSecondaryButton>
                  <CrystalPrimaryButton onClick={handleSubmitOrder}>
                    Submit Demo Order
                  </CrystalPrimaryButton>
                </div>
              )}
            </div>
          </div>
        )}
      </GlassModal>
    </div>
  );
};
