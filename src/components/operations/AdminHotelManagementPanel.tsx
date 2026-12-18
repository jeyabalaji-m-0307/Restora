import React, { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CalendarCheck,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  Globe,
  Image as ImageIcon,
  Lock,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Trash2,
  Upload,
  Utensils,
  XCircle,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassModal,
  GlassStatCard,
} from '../crystal';
import { useToast } from '../ui';
import { INDIA_STATES_AND_UTS } from '../../data/indiaGeography';
import {
  RECOVERED_SHOWCASE_HOTELS,
  RECOVERED_SHOWCASE_MENU_CATEGORIES,
  RECOVERED_SHOWCASE_MENU_ITEMS,
  RECOVERED_SHOWCASE_RESTAURANTS,
} from '../../data/showcaseRecovery';
import { normalizeToE164Phone } from '../../lib/indianPhone';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { subscribeTablesWithReconnect } from '../../lib/realtimeSync';
import {
  uploadMenuDocumentOrImage,
  uploadRestaurantImage,
} from '../../services/storageService';
import {
  livePlatformService,
  type AdminHotelUpsertInput,
  type AdminRestaurantUpsertInput,
  type CsvHotelImportRow,
  type LiveHotelRow,
} from '../../services/livePlatformService';
import type { MenuCategory, MenuItem, Restaurant } from '../../types';

const PROPERTY_CATEGORIES = [
  'Luxury Hotel & Dining',
  'Heritage Palace',
  'Premium Resort',
  'Boutique Hotel',
  'Fine Dining',
  'Luxury Hotel Dining',
  'Family Restaurant',
  'Cafe & Bakery',
  'Resort Dining',
  'Traditional Regional',
];

const RESTAURANT_TYPES = [
  'Hotel Flagship Dining',
  'Fine Dining',
  'Family Restaurant',
  'Cafe & Bakery',
  'Casual Dining',
  'Signature Lounge & Bar',
  'Heritage Courtyard',
  'Traditional Regional',
];

const PRICE_RANGES = ['₹', '₹₹', '₹₹₹', '₹₹₹₹'] as const;
const WEEKLY_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DINING_SERVICES = [
  'Dine-in',
  'Table Reservations',
  'Private Dining',
  'Family Dining',
  'Buffet',
  'Chef Tasting',
  'Valet Parking',
  'Rooftop Seating',
  'Bar & Lounge',
];

const GALLERY_BUCKET_KEYS = [
  { key: 'interior', label: 'Interior Images' },
  { key: 'exterior', label: 'Exterior Images' },
  { key: 'dining_area', label: 'Dining Area Images' },
  { key: 'food', label: 'Food Gallery' },
  { key: 'menu', label: 'Menu Images' },
] as const;

type GalleryBucketKey = (typeof GALLERY_BUCKET_KEYS)[number]['key'];

interface UnifiedAdminListing {
  id: string;
  slug: string;
  name: string;
  brandName: string | null;
  listingType: 'hotel' | 'restaurant';
  sourceType: 'admin' | 'showcase';
  dataSource: string;
  originKind: 'demo' | 'admin_starter' | 'admin_verified' | 'showcase';
  category: string;
  cuisineLabel: string;
  priceLabel: string;
  city: string;
  state: string;
  pinCode: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  email: string | null;
  coverImageUrl: string | null;
  seatingCapacity: number;
  publicationStatus: 'published' | 'draft' | 'unpublished';
  verificationStatus: string;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
  hotelRecord?: LiveHotelRow;
  restaurantRecord?: Restaurant;
  linkedRestaurantId?: string | null;
}

interface ListingFormState {
  id?: string;
  listingType: 'hotel' | 'restaurant';
  name: string;
  brand_name: string;
  slug: string;
  property_category: string;
  restaurant_type: string;
  cuisine_types_text: string;
  price_range: string;
  description: string;
  email: string;
  phone: string;
  website_url: string;
  instagram: string;
  facebook: string;
  country: string;
  state: string;
  district: string;
  city: string;
  area: string;
  address: string;
  pin_code: string;
  latitude: string;
  longitude: string;
  google_place_id: string;
  cover_image_url: string;
  logo_url: string;
  menu_document_url: string;
  gallery_categories: Record<GalleryBucketKey, string[]>;
  open_time: string;
  close_time: string;
  operating_days: string[];
  dining_services: string[];
  table_capacity: string;
  accepting_reservations: boolean;
  amenities_text: string;
  special_facilities_text: string;
  verification_status: 'pending' | 'verified' | 'rejected';
  publication_status: 'draft' | 'published' | 'unpublished';
  is_featured: boolean;
  is_active: boolean;
  syncLinkedRestaurant: boolean;
}

const EMPTY_GALLERY_CATEGORIES = (): Record<GalleryBucketKey, string[]> => ({
  interior: [],
  exterior: [],
  dining_area: [],
  food: [],
  menu: [],
});

const INITIAL_FORM_STATE = (listingType: 'hotel' | 'restaurant' = 'hotel'): ListingFormState => ({
  listingType,
  name: '',
  brand_name: '',
  slug: '',
  property_category: listingType === 'hotel' ? 'Luxury Hotel & Dining' : 'Fine Dining',
  restaurant_type: listingType === 'hotel' ? 'Hotel Flagship Dining' : 'Fine Dining',
  cuisine_types_text: 'South Indian, North Indian, Coastal Indian',
  price_range: '₹₹₹',
  description: '',
  email: '',
  phone: '',
  website_url: '',
  instagram: '',
  facebook: '',
  country: 'India',
  state: 'Tamil Nadu',
  district: '',
  city: 'Chennai',
  area: '',
  address: '',
  pin_code: '',
  latitude: '',
  longitude: '',
  google_place_id: '',
  cover_image_url: '',
  logo_url: '',
  menu_document_url: '',
  gallery_categories: EMPTY_GALLERY_CATEGORIES(),
  open_time: '11:00',
  close_time: '23:30',
  operating_days: [...WEEKLY_DAYS],
  dining_services: ['Dine-in', 'Table Reservations'],
  table_capacity: '48',
  accepting_reservations: true,
  amenities_text: 'Valet Parking, Wi-Fi, Air Conditioning, Private Dining',
  special_facilities_text: 'Wheelchair Access, Family Friendly',
  verification_status: 'verified',
  publication_status: 'published',
  is_featured: false,
  is_active: true,
  syncLinkedRestaurant: true,
});

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseHotelCsv(csvText: string): CsvHotelImportRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const rows: CsvHotelImportRow[] = [];
  for (let i = 1; i < lines.length; i += 1) {
    const vals = parseCsvLine(lines[i]);
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rec[h] = vals[idx] ?? '';
    });
    const latNum = rec.latitude ? Number(rec.latitude) : null;
    const lngNum = rec.longitude ? Number(rec.longitude) : null;
    const capNum = rec.table_capacity ? Number(rec.table_capacity) : undefined;
    rows.push({
      name: rec.name || '',
      brand_name: rec.brand_name || undefined,
      property_category: rec.property_category || undefined,
      restaurant_type: rec.restaurant_type || undefined,
      cuisine_types: rec.cuisine_types
        ? rec.cuisine_types
            .split('|')
            .map((c) => c.trim())
            .filter(Boolean)
        : undefined,
      price_range: rec.price_range || undefined,
      city: rec.city || '',
      state: rec.state || '',
      district: rec.district || undefined,
      area: rec.area || undefined,
      address: rec.address || undefined,
      pin_code: rec.pin_code || undefined,
      phone: rec.phone || undefined,
      email: rec.email || undefined,
      website_url: rec.website_url || undefined,
      latitude: latNum !== null && Number.isFinite(latNum) ? latNum : null,
      longitude: lngNum !== null && Number.isFinite(lngNum) ? lngNum : null,
      google_place_id: rec.google_place_id || undefined,
      table_capacity: capNum !== undefined && Number.isFinite(capNum) ? capNum : undefined,
      description: rec.description || undefined,
    });
  }
  return rows;
}

function splitCommaList(value: string): string[] {
  return value
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

function priceRangeToTier(priceRange: string): 1 | 2 | 3 | 4 {
  if (priceRange === '₹') return 1;
  if (priceRange === '₹₹') return 2;
  if (priceRange === '₹₹₹₹') return 4;
  return 3;
}

function tierToPriceRange(tier: number | undefined | null): string {
  if (tier === 1) return '₹';
  if (tier === 2) return '₹₹';
  if (tier === 4) return '₹₹₹₹';
  return '₹₹₹';
}

export const AdminHotelManagementPanel: React.FC = () => {
  const { toast } = useToast();
  const channelSuffix = useId().replace(/[^a-zA-Z0-9]/g, '');

  const [liveHotels, setLiveHotels] = useState<LiveHotelRow[]>([]);
  const [liveRestaurants, setLiveRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'admin' | 'showcase' | 'demo_seed' | 'admin_starter'>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'hotel' | 'restaurant'>('all');
  const [pubFilter, setPubFilter] = useState<'all' | 'published' | 'draft' | 'unpublished' | 'featured'>('all');

  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<ListingFormState>(() => INITIAL_FORM_STATE('hotel'));
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [previewListing, setPreviewListing] = useState<UnifiedAdminListing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UnifiedAdminListing | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Menu Management Modal state
  const [menuTarget, setMenuTarget] = useState<{
    listingName: string;
    restaurantId: string;
    isShowcase: boolean;
  } | null>(null);
  const [menuCats, setMenuCats] = useState<MenuCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(false);
  const [catNameDraft, setCatNameDraft] = useState('');
  const [catDescDraft, setCatDescDraft] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [dishName, setDishName] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishPriceInr, setDishPriceInr] = useState('450');
  const [dishCategoryId, setDishCategoryId] = useState('');
  const [dishDietary, setDishDietary] = useState<'veg' | 'non_veg' | 'vegan'>('veg');
  const [dishImageUrl, setDishImageUrl] = useState('');
  const [dishAvailable, setDishAvailable] = useState(true);
  const [dishFeatured, setDishFeatured] = useState(false);
  const [dishSaving, setDishSaving] = useState(false);
  const [uploadingDishImg, setUploadingDishImg] = useState(false);

  // CSV Modal
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvPreviewRows, setCsvPreviewRows] = useState<CsvHotelImportRow[]>([]);
  const [csvFileName, setCsvFileName] = useState<string>('');
  const [importingCsv, setImportingCsv] = useState(false);
  const [csvReport, setCsvReport] = useState<{
    importedCount: number;
    skippedDuplicates: number;
    errors: string[];
  } | null>(null);

  const loadListings = useCallback(async () => {
    setLoading(true);
    const [hList, rList] = await Promise.all([
      livePlatformService.fetchAllHotelsAdmin(),
      livePlatformService.fetchAllRestaurantsAdmin(),
    ]);
    setLiveHotels(hList);
    setLiveRestaurants(rList);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadListings();
  }, [loadListings]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;

    return subscribeTablesWithReconnect({
      client: supabase,
      channelName: `admin-unified-listings-${channelSuffix}`,
      tables: [
        { table: 'hotels' },
        { table: 'restaurants' },
        { table: 'hotel_images' },
        { table: 'menu_categories' },
        { table: 'menu_items' },
        { table: 'qr_codes' },
        { table: 'restaurant_tables' },
        { table: 'seed_manifest' },
      ],
      onSync: () => {
        void loadListings();
        if (menuTarget && !menuTarget.isShowcase) {
          void livePlatformService.fetchRestaurantMenuAdmin(menuTarget.restaurantId).then((menuRes) => {
            setMenuCats(menuRes.categories);
            setMenuItems(menuRes.items);
          });
        }
      },
    });
  }, [channelSuffix, loadListings, menuTarget]);

  const unifiedListings = useMemo<UnifiedAdminListing[]>(() => {
    const adminHotelRows: UnifiedAdminListing[] = liveHotels.map((h) => {
      const linked = liveRestaurants.find((r) => r.hotel_id === h.id);
      const rawPub = (h.publication_status ?? (h.status === 'approved' ? 'published' : 'draft')) as
        | 'published'
        | 'draft'
        | 'unpublished';
      const ds = h.data_source || 'admin_curated';
      const originKind: UnifiedAdminListing['originKind'] =
        ds === 'demo_seed'
          ? 'demo'
          : ds === 'admin_starter'
          ? 'admin_starter'
          : h.source_type === 'showcase'
          ? 'showcase'
          : 'admin_verified';
      return {
        id: h.id,
        slug: h.slug,
        name: h.name,
        brandName: h.brand_name ?? null,
        listingType: h.listing_type === 'restaurant' ? 'restaurant' : 'hotel',
        sourceType: h.source_type === 'showcase' ? 'showcase' : 'admin',
        dataSource: ds,
        originKind,
        category: h.property_category || 'Luxury Hotel & Dining',
        cuisineLabel: (h.cuisine_types ?? []).join(', ') || 'Multi-Cuisine',
        priceLabel: h.price_range || '₹₹₹',
        city: h.city,
        state: h.state,
        pinCode: h.pin_code ?? null,
        address: h.address ?? null,
        latitude: h.latitude ?? null,
        longitude: h.longitude ?? null,
        phone: h.phone ?? null,
        email: h.email ?? null,
        coverImageUrl: h.cover_image_url ?? null,
        seatingCapacity: h.table_capacity ?? 0,
        publicationStatus: rawPub,
        verificationStatus: h.verification_status ?? (h.is_verified ? 'verified' : 'pending'),
        isFeatured: Boolean(h.is_featured),
        isActive: h.is_active !== false,
        createdAt: h.created_at,
        hotelRecord: h,
        linkedRestaurantId: linked?.id ?? null,
      };
    });

    // Standalone restaurants (exclude hotel_id-linked dining extensions so each hotel isn't duplicated)
    const adminStandaloneRests: UnifiedAdminListing[] = liveRestaurants
      .filter((r) => !r.hotel_id)
      .map((r) => {
        const rawPub = (r.publication_status ?? (r.status === 'approved' ? 'published' : 'draft')) as
          | 'published'
          | 'draft'
          | 'unpublished';
        const ds = r.data_source || 'admin_curated';
        const originKind: UnifiedAdminListing['originKind'] =
          ds === 'demo_seed'
            ? 'demo'
            : ds === 'admin_starter'
            ? 'admin_starter'
            : r.source_type === 'showcase'
            ? 'showcase'
            : 'admin_verified';
        return {
          id: r.id,
          slug: r.slug,
          name: r.name,
          brandName: r.brand_name ?? null,
          listingType: 'restaurant',
          sourceType: r.source_type === 'showcase' ? 'showcase' : 'admin',
          dataSource: ds,
          originKind,
          category: r.restaurant_category || 'Fine Dining',
          cuisineLabel: r.cuisine || 'Indian Cuisine',
          priceLabel: tierToPriceRange(r.price_tier),
          city: r.city,
          state: r.state || 'India',
          pinCode: r.pin_code ?? null,
          address: r.address ?? null,
          latitude: r.latitude ?? null,
          longitude: r.longitude ?? null,
          phone: r.phone ?? null,
          email: r.email ?? null,
          coverImageUrl: r.cover_image_url ?? null,
          seatingCapacity: r.seating_capacity ?? 0,
          publicationStatus: rawPub,
          verificationStatus: r.is_verified ? 'verified' : 'pending',
          isFeatured: Boolean(r.is_featured),
          isActive: r.is_active !== false,
          createdAt: r.created_at,
          restaurantRecord: r,
          linkedRestaurantId: r.id,
        };
      });

    const showcaseHotels: UnifiedAdminListing[] = RECOVERED_SHOWCASE_HOTELS.map((h) => ({
      id: h.id,
      slug: h.slug || h.id,
      name: h.name,
      brandName: 'RESTORA Showcase Collection',
      listingType: 'hotel',
      sourceType: 'showcase',
      dataSource: 'showcase_recovered',
      originKind: 'showcase',
      category: h.propertyCategory,
      cuisineLabel: (h.cuisines ?? []).join(', ') || 'Signature Hospitality',
      priceLabel: h.priceRange || '₹₹₹₹',
      city: h.city,
      state: h.state || h.region,
      pinCode: h.pinCode ?? null,
      address: h.address ?? null,
      latitude: h.latitude ?? null,
      longitude: h.longitude ?? null,
      phone: h.conciergePhone ?? null,
      email: null,
      coverImageUrl: h.heroImage || null,
      seatingCapacity: 60,
      publicationStatus: 'published',
      verificationStatus: 'verified',
      isFeatured: Boolean(h.isFeatured),
      isActive: true,
      createdAt: '2026-01-10T10:00:00Z',
      linkedRestaurantId: h.primaryVirtualRestaurantId || null,
    }));

    const showcaseRestaurants: UnifiedAdminListing[] = RECOVERED_SHOWCASE_RESTAURANTS.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      brandName: 'RESTORA Showcase Dining',
      listingType: 'restaurant',
      sourceType: 'showcase',
      dataSource: 'showcase_recovered',
      originKind: 'showcase',
      category: r.restaurant_category || 'Fine Dining',
      cuisineLabel: r.cuisine,
      priceLabel: tierToPriceRange(r.price_tier),
      city: r.city,
      state: r.state || 'India',
      pinCode: r.pin_code ?? null,
      address: r.address ?? null,
      latitude: r.latitude ?? null,
      longitude: r.longitude ?? null,
      phone: r.phone ?? null,
      email: r.email ?? null,
      coverImageUrl: r.cover_image_url ?? null,
      seatingCapacity: 48,
      publicationStatus: 'published',
      verificationStatus: 'verified',
      isFeatured: Boolean(r.is_featured),
      isActive: true,
      createdAt: r.created_at,
      linkedRestaurantId: r.id,
    }));

    return [...adminHotelRows, ...adminStandaloneRests, ...showcaseHotels, ...showcaseRestaurants];
  }, [liveHotels, liveRestaurants]);

  const metrics = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const hotelsCount = unifiedListings.filter((l) => l.listingType === 'hotel').length;
    const restaurantsCount = unifiedListings.filter((l) => l.listingType === 'restaurant').length;
    const publishedCount = unifiedListings.filter(
      (l) => l.publicationStatus === 'published' && l.isActive
    ).length;
    const draftCount = unifiedListings.filter(
      (l) => l.publicationStatus === 'draft' || l.publicationStatus === 'unpublished'
    ).length;
    const featuredCount = unifiedListings.filter((l) => l.isFeatured).length;
    const recentCount = unifiedListings.filter(
      (l) => l.sourceType === 'admin' && new Date(l.createdAt).getTime() >= sevenDaysAgo
    ).length;
    const adminManagedCount = unifiedListings.filter((l) => l.sourceType === 'admin').length;

    return {
      total: unifiedListings.length,
      hotelsCount,
      restaurantsCount,
      publishedCount,
      draftCount,
      featuredCount,
      recentCount,
      adminManagedCount,
    };
  }, [unifiedListings]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedListings.filter((item) => {
      if (sourceFilter === 'demo_seed') {
        if (item.dataSource !== 'demo_seed') return false;
      } else if (sourceFilter === 'admin_starter') {
        if (item.dataSource !== 'admin_starter') return false;
      } else if (sourceFilter !== 'all' && item.sourceType !== sourceFilter) {
        return false;
      }
      if (typeFilter !== 'all' && item.listingType !== typeFilter) return false;
      if (pubFilter === 'featured') {
        if (!item.isFeatured) return false;
      } else if (pubFilter !== 'all' && item.publicationStatus !== pubFilter) {
        return false;
      }
      if (
        q &&
        !`${item.name} ${item.brandName ?? ''} ${item.city} ${item.state} ${item.cuisineLabel} ${item.category} ${item.pinCode ?? ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [pubFilter, searchQuery, sourceFilter, typeFilter, unifiedListings]);

  const openCreateModal = (type: 'hotel' | 'restaurant') => {
    setForm(INITIAL_FORM_STATE(type));
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (listing: UnifiedAdminListing) => {
    if (listing.sourceType === 'showcase') {
      toast({
        title: 'RESTORA Showcase Protected',
        description: 'Showcase listings are read-only reference properties. Create an Admin listing to customize persistently in Supabase.',
        variant: 'info',
      });
      return;
    }

    if (listing.listingType === 'hotel' && listing.hotelRecord) {
      const hotel = listing.hotelRecord;
      const oh = (hotel.opening_hours ?? {}) as { open?: string; close?: string; days?: string[] };
      const sl = (hotel.social_links ?? {}) as Record<string, string>;
      const rawGal = (hotel.gallery_categories ?? {}) as Record<string, string[]>;
      setForm({
        id: hotel.id,
        listingType: 'hotel',
        name: hotel.name,
        brand_name: hotel.brand_name ?? '',
        slug: hotel.slug,
        property_category: hotel.property_category ?? PROPERTY_CATEGORIES[0],
        restaurant_type: hotel.restaurant_type ?? RESTAURANT_TYPES[0],
        cuisine_types_text: (hotel.cuisine_types ?? []).join(', '),
        price_range: hotel.price_range ?? '₹₹₹',
        description: hotel.description ?? '',
        email: hotel.email ?? '',
        phone: hotel.phone ?? '',
        website_url: hotel.website_url ?? '',
        instagram: sl.instagram ?? '',
        facebook: sl.facebook ?? '',
        country: hotel.country ?? 'India',
        state: hotel.state || 'Tamil Nadu',
        district: hotel.district ?? '',
        city: hotel.city,
        area: hotel.area ?? '',
        address: hotel.address ?? '',
        pin_code: hotel.pin_code ?? '',
        latitude: hotel.latitude !== null && hotel.latitude !== undefined ? String(hotel.latitude) : '',
        longitude: hotel.longitude !== null && hotel.longitude !== undefined ? String(hotel.longitude) : '',
        google_place_id: hotel.google_place_id ?? '',
        cover_image_url: hotel.cover_image_url ?? '',
        logo_url: hotel.logo_url ?? '',
        menu_document_url: hotel.menu_document_url ?? '',
        gallery_categories: {
          interior: Array.isArray(rawGal.interior) ? rawGal.interior : [],
          exterior: Array.isArray(rawGal.exterior) ? rawGal.exterior : [],
          dining_area: Array.isArray(rawGal.dining_area) ? rawGal.dining_area : [],
          food: Array.isArray(rawGal.food) ? rawGal.food : [],
          menu: Array.isArray(rawGal.menu) ? rawGal.menu : [],
        },
        open_time: oh.open ?? '11:00',
        close_time: oh.close ?? '23:30',
        operating_days: Array.isArray(oh.days) && oh.days.length > 0 ? oh.days : [...WEEKLY_DAYS],
        dining_services: Array.isArray(hotel.dining_services) ? hotel.dining_services : ['Dine-in'],
        table_capacity: String(hotel.table_capacity ?? 48),
        accepting_reservations: hotel.accepting_reservations ?? true,
        amenities_text: (hotel.amenities ?? []).join(', '),
        special_facilities_text: (hotel.special_facilities ?? []).join(', '),
        verification_status:
          (hotel.verification_status as 'pending' | 'verified' | 'rejected') ||
          (hotel.is_verified ? 'verified' : 'pending'),
        publication_status:
          (hotel.publication_status as 'draft' | 'published' | 'unpublished') ||
          (hotel.status === 'approved' ? 'published' : 'draft'),
        is_featured: Boolean(hotel.is_featured),
        is_active: hotel.is_active ?? true,
        syncLinkedRestaurant: true,
      });
    } else if (listing.restaurantRecord) {
      const rest = listing.restaurantRecord;
      const oh = (rest.operating_hours_json ?? {}) as { open?: string; close?: string; days?: string[] };
      setForm({
        ...INITIAL_FORM_STATE('restaurant'),
        id: rest.id,
        name: rest.name,
        brand_name: rest.brand_name ?? '',
        slug: rest.slug,
        property_category: rest.restaurant_category ?? 'Fine Dining',
        restaurant_type: rest.restaurant_category ?? 'Fine Dining',
        cuisine_types_text: rest.cuisine ?? '',
        price_range: tierToPriceRange(rest.price_tier),
        description: rest.description ?? '',
        email: rest.email ?? '',
        phone: rest.phone ?? '',
        website_url: rest.website_url ?? '',
        country: 'India',
        state: rest.state || 'Tamil Nadu',
        district: rest.district ?? '',
        city: rest.city,
        area: rest.neighborhood ?? '',
        address: rest.address ?? '',
        pin_code: rest.pin_code ?? '',
        latitude: rest.latitude !== null && rest.latitude !== undefined ? String(rest.latitude) : '',
        longitude: rest.longitude !== null && rest.longitude !== undefined ? String(rest.longitude) : '',
        google_place_id: rest.google_place_id ?? '',
        cover_image_url: rest.cover_image_url ?? '',
        logo_url: rest.logo_url ?? '',
        menu_document_url: rest.menu_document_url ?? '',
        gallery_categories: {
          ...EMPTY_GALLERY_CATEGORIES(),
          dining_area: Array.isArray(rest.gallery_urls) ? rest.gallery_urls : [],
        },
        open_time: oh.open ?? '11:00',
        close_time: oh.close ?? '23:30',
        operating_days: Array.isArray(oh.days) && oh.days.length > 0 ? oh.days : [...WEEKLY_DAYS],
        dining_services: Array.isArray(rest.dining_options) && rest.dining_options.length > 0 ? rest.dining_options : ['Dine-in'],
        table_capacity: String(rest.seating_capacity ?? 48),
        accepting_reservations: rest.is_accepting_reservations,
        amenities_text: Array.isArray(rest.facilities) ? rest.facilities.join(', ') : '',
        verification_status: rest.is_verified ? 'verified' : 'pending',
        publication_status:
          (rest.publication_status as 'draft' | 'published' | 'unpublished') ||
          (rest.status === 'approved' ? 'published' : 'draft'),
        is_featured: Boolean(rest.is_featured),
        is_active: rest.is_active !== false,
      });
    }

    setFormError(null);
    setEditorOpen(true);
  };

  const handleStorageUpload = async (
    target: 'cover' | 'logo' | 'menu_doc' | GalleryBucketKey,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    setUploadingKey(target);
    const propertyFolder = (form.id || `draft-${form.city || 'india'}`).toLowerCase().replace(/[^a-z0-9-]/g, '-');

    if (target === 'menu_doc') {
      const { publicUrl, error } = await uploadMenuDocumentOrImage(propertyFolder, files[0]);
      setUploadingKey(null);
      if (error || !publicUrl) {
        toast({ title: 'Menu upload failed', description: error ?? 'Upload failed', variant: 'error' });
        return;
      }
      setForm((prev) => ({ ...prev, menu_document_url: publicUrl }));
      toast({ title: 'Menu asset uploaded', description: 'Stored cleanly in Supabase Storage.', variant: 'success' });
      return;
    }

    const bucket = form.listingType === 'restaurant' ? 'restaurant-images' : 'hotel-images';
    const uploadedUrls: string[] = [];
    for (const file of Array.from(files)) {
      const { publicUrl, error } = await uploadRestaurantImage(bucket, propertyFolder, file);
      if (error || !publicUrl) {
        toast({
          title: 'Image upload failed',
          description: error ?? `Could not upload file to ${bucket} bucket.`,
          variant: 'error',
        });
      } else {
        uploadedUrls.push(publicUrl);
      }
    }

    if (uploadedUrls.length > 0) {
      setForm((prev) => {
        if (target === 'cover') return { ...prev, cover_image_url: uploadedUrls[0] };
        if (target === 'logo') return { ...prev, logo_url: uploadedUrls[0] };
        return {
          ...prev,
          gallery_categories: {
            ...prev.gallery_categories,
            [target]: [...prev.gallery_categories[target], ...uploadedUrls],
          },
        };
      });
      toast({
        title: `${uploadedUrls.length} image(s) uploaded`,
        description: `Stored cleanly in Supabase Storage (${bucket}).`,
        variant: 'success',
      });
    }
    setUploadingKey(null);
  };

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.name.trim() || !form.city.trim() || !form.state.trim()) {
      setFormError('Listing Name, State, and City are required.');
      return;
    }

    if (form.pin_code.trim() && !/^\d{6}$/.test(form.pin_code.trim())) {
      setFormError('Indian PIN code must be exactly 6 digits (e.g., 600004).');
      return;
    }

    let normalizedPhone: string | null = form.phone.trim() || null;
    if (normalizedPhone) {
      const check = normalizeToE164Phone(normalizedPhone, '+91');
      if (check.valid && check.e164) normalizedPhone = check.e164;
    }

    const latVal = form.latitude.trim() ? Number(form.latitude.trim()) : null;
    const lngVal = form.longitude.trim() ? Number(form.longitude.trim()) : null;
    if ((latVal !== null && !Number.isFinite(latVal)) || (lngVal !== null && !Number.isFinite(lngVal))) {
      setFormError('Latitude and Longitude must be valid decimal coordinates.');
      return;
    }

    const capVal = Number(form.table_capacity) || 0;
    const derivedStatus: 'pending' | 'approved' | 'rejected' =
      form.verification_status === 'rejected'
        ? 'rejected'
        : form.verification_status === 'verified' && form.publication_status !== 'draft'
        ? 'approved'
        : 'pending';

    setSaving(true);

    if (form.listingType === 'restaurant') {
      const mergedGallery = Array.from(
        new Set(
          [form.cover_image_url, ...Object.values(form.gallery_categories).flat()].filter(Boolean)
        )
      );
      const restInput: AdminRestaurantUpsertInput = {
        ...(form.id ? { id: form.id } : {}),
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        brand_name: form.brand_name.trim() || null,
        restaurant_category: form.property_category,
        cuisine: splitCommaList(form.cuisine_types_text).join(', ') || 'Indian Cuisine',
        price_tier: priceRangeToTier(form.price_range),
        description: form.description.trim() || null,
        phone: normalizedPhone,
        email: form.email.trim() || null,
        website_url: form.website_url.trim() || null,
        state: form.state.trim(),
        district: form.district.trim() || null,
        city: form.city.trim(),
        neighborhood: form.area.trim() || form.city.trim(),
        address: form.address.trim() || `${form.city.trim()}, ${form.state.trim()}`,
        pin_code: form.pin_code.trim() || null,
        latitude: latVal,
        longitude: lngVal,
        google_place_id: form.google_place_id.trim() || null,
        cover_image_url: form.cover_image_url.trim() || null,
        logo_url: form.logo_url.trim() || null,
        menu_document_url: form.menu_document_url.trim() || null,
        gallery_urls: mergedGallery,
        facilities: splitCommaList(form.amenities_text),
        dining_options: form.dining_services,
        operating_hours_json: {
          open: form.open_time,
          close: form.close_time,
          days: form.operating_days,
        },
        seating_capacity: capVal,
        is_accepting_reservations: form.accepting_reservations,
        status: derivedStatus,
        publication_status: form.publication_status,
        is_featured: form.is_featured,
        is_verified: form.verification_status === 'verified',
        is_active: form.is_active,
      };

      const res = await livePlatformService.upsertRestaurantAdmin(restInput);
      setSaving(false);
      if (res.error || !res.restaurant) {
        setFormError(res.error ?? 'Could not save standalone restaurant in Supabase.');
        return;
      }
      toast({
        title: form.id ? 'Restaurant updated in Supabase' : 'Standalone Restaurant added',
        description:
          res.restaurant.publication_status === 'published'
            ? `${res.restaurant.name} is now live on customer discovery.`
            : `${res.restaurant.name} saved as ${res.restaurant.publication_status}.`,
        variant: 'success',
      });
      setEditorOpen(false);
      await loadListings();
      return;
    }

    const hotelInput: AdminHotelUpsertInput = {
      ...(form.id ? { id: form.id } : {}),
      listing_type: 'hotel',
      name: form.name.trim(),
      slug: form.slug.trim() || undefined,
      brand_name: form.brand_name.trim() || null,
      property_category: form.property_category,
      restaurant_type: form.restaurant_type,
      cuisine_types: splitCommaList(form.cuisine_types_text),
      price_range: form.price_range,
      description: form.description.trim() || null,
      email: form.email.trim() || null,
      phone: normalizedPhone,
      website_url: form.website_url.trim() || null,
      social_links: {
        ...(form.instagram.trim() ? { instagram: form.instagram.trim() } : {}),
        ...(form.facebook.trim() ? { facebook: form.facebook.trim() } : {}),
      },
      country: form.country.trim() || 'India',
      state: form.state.trim(),
      district: form.district.trim() || null,
      city: form.city.trim(),
      area: form.area.trim() || null,
      address: form.address.trim() || null,
      pin_code: form.pin_code.trim() || null,
      latitude: latVal,
      longitude: lngVal,
      google_place_id: form.google_place_id.trim() || null,
      cover_image_url: form.cover_image_url.trim() || null,
      logo_url: form.logo_url.trim() || null,
      menu_document_url: form.menu_document_url.trim() || null,
      gallery_categories: form.gallery_categories,
      opening_hours: {
        open: form.open_time,
        close: form.close_time,
        days: form.operating_days,
      },
      dining_services: form.dining_services,
      table_capacity: capVal,
      accepting_reservations: form.accepting_reservations,
      amenities: splitCommaList(form.amenities_text),
      special_facilities: splitCommaList(form.special_facilities_text),
      verification_status: form.verification_status,
      publication_status: form.publication_status,
      status: derivedStatus,
      is_featured: form.is_featured,
      is_active: form.is_active,
      source_type: 'admin',
      data_source: 'admin_curated',
    };

    const res = await livePlatformService.upsertHotelAdmin(hotelInput, {
      syncLinkedRestaurant: form.syncLinkedRestaurant,
    });
    setSaving(false);

    if (res.error || !res.hotel) {
      setFormError(res.error ?? 'Could not save hotel record in Supabase.');
      return;
    }

    toast({
      title: form.id ? 'Hotel updated in Supabase' : 'Hotel added in Supabase',
      description:
        res.hotel.publication_status === 'published' && res.hotel.status === 'approved'
          ? `${res.hotel.name} is now live on customer discovery.`
          : `${res.hotel.name} saved as ${res.hotel.publication_status} (${res.hotel.verification_status}).`,
      variant: 'success',
    });
    setEditorOpen(false);
    await loadListings();
  };

  const handleTogglePublish = async (listing: UnifiedAdminListing) => {
    if (listing.sourceType === 'showcase') return;
    const isCurrentlyPublished =
      listing.publicationStatus === 'published' && listing.isActive;

    const patch = isCurrentlyPublished
      ? { publication_status: 'unpublished' as const, status: 'pending' as const }
      : {
          publication_status: 'published' as const,
          status: 'approved' as const,
          is_active: true,
        };

    const res =
      listing.listingType === 'hotel'
        ? await livePlatformService.setHotelPublicationAdmin(listing.id, {
            ...patch,
            ...(isCurrentlyPublished ? {} : { verification_status: 'verified' }),
          })
        : await livePlatformService.setRestaurantPublicationAdmin(listing.id, {
            ...patch,
            ...(isCurrentlyPublished ? {} : { is_verified: true }),
          });

    if (res.error) {
      toast({ title: 'Publication update failed', description: res.error, variant: 'error' });
      return;
    }

    toast({
      title: isCurrentlyPublished ? 'Listing unpublished' : 'Listing published live',
      description: `${listing.name} synchronized across RESTORA customer discovery.`,
      variant: isCurrentlyPublished ? 'info' : 'success',
    });
    await loadListings();
  };

  const handleToggleFeatured = async (listing: UnifiedAdminListing) => {
    if (listing.sourceType === 'showcase') return;
    const nextFeatured = !listing.isFeatured;
    const res =
      listing.listingType === 'hotel'
        ? await livePlatformService.setHotelPublicationAdmin(listing.id, { is_featured: nextFeatured })
        : await livePlatformService.setRestaurantPublicationAdmin(listing.id, { is_featured: nextFeatured });
    if (res.error) {
      toast({ title: 'Could not update featured state', description: res.error, variant: 'error' });
      return;
    }
    toast({
      title: nextFeatured ? 'Added to Featured Listings' : 'Removed from Featured Listings',
      description: `${listing.name} updated in Supabase.`,
      variant: 'success',
    });
    await loadListings();
  };

  const confirmDeleteListing = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.sourceType === 'showcase') {
      toast({
        title: 'Protected Showcase Listing',
        description: 'RESTORA Showcase listings cannot be deleted.',
        variant: 'error',
      });
      setDeleteTarget(null);
      return;
    }

    setDeleting(true);
    const res =
      deleteTarget.listingType === 'hotel'
        ? await livePlatformService.deleteHotelAdmin(deleteTarget.id)
        : await livePlatformService.deleteRestaurantAdmin(deleteTarget.id);
    setDeleting(false);

    if (res.error) {
      toast({ title: 'Delete failed', description: res.error, variant: 'error' });
      return;
    }
    toast({
      title: 'Listing permanently deleted',
      description: `${deleteTarget.name} removed from Supabase.`,
      variant: 'info',
    });
    setDeleteTarget(null);
    await loadListings();
  };

  const handleAdoptStarter = async (listing: UnifiedAdminListing) => {
    const res =
      listing.listingType === 'hotel'
        ? await livePlatformService.adoptStarterHotelAdmin(listing.id, listing.linkedRestaurantId)
        : await livePlatformService.adoptStarterRestaurantAdmin(listing.id);
    if (res.error) {
      toast({ title: 'Could not adopt starter record', description: res.error, variant: 'error' });
      return;
    }
    toast({
      title: 'Starter Record Adopted & Verified',
      description: `${listing.name} promoted to Admin-Verified in Supabase and seed manifest updated.`,
      variant: 'success',
    });
    await loadListings();
  };

  // ---- MENU MANAGEMENT HANDLERS ----
  const openMenuManager = async (listing: UnifiedAdminListing) => {
    if (listing.sourceType === 'showcase' && listing.dataSource !== 'demo_seed') {
      const restId = listing.linkedRestaurantId || listing.id;
      const cats = RECOVERED_SHOWCASE_MENU_CATEGORIES.filter((c) => c.restaurant_id === restId);
      const items = RECOVERED_SHOWCASE_MENU_ITEMS.filter((i) => i.restaurant_id === restId);
      setMenuCats(cats);
      setMenuItems(items);
      setMenuTarget({ listingName: listing.name, restaurantId: restId, isShowcase: true });
      return;
    }

    let targetRestId = listing.linkedRestaurantId;
    if (!targetRestId && listing.listingType === 'hotel' && listing.hotelRecord) {
      // Auto-sync a linked dining record so the admin can manage its menu immediately
      const syncRes = await livePlatformService.upsertHotelAdmin(
        {
          id: listing.hotelRecord.id,
          name: listing.hotelRecord.name,
          state: listing.hotelRecord.state,
          city: listing.hotelRecord.city,
        },
        { syncLinkedRestaurant: true }
      );
      targetRestId = syncRes.linkedRestaurantId ?? null;
    }

    if (!targetRestId) {
      toast({
        title: 'Dining record unavailable',
        description: 'Enable "Sync Linked Restaurant Record" in Edit to manage menus for this property.',
        variant: 'error',
      });
      return;
    }

    setMenuTarget({ listingName: listing.name, restaurantId: targetRestId, isShowcase: false });
    setMenuLoading(true);
    const menuRes = await livePlatformService.fetchRestaurantMenuAdmin(targetRestId);
    setMenuLoading(false);
    setMenuCats(menuRes.categories);
    setMenuItems(menuRes.items);
    setDishCategoryId(menuRes.categories[0]?.id ?? '');
  };

  const handleAddMenuCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuTarget || menuTarget.isShowcase || !catNameDraft.trim()) return;
    const res = await livePlatformService.upsertMenuCategoryAdmin(menuTarget.restaurantId, {
      name: catNameDraft.trim(),
      description: catDescDraft.trim() || null,
      sort_order: menuCats.length + 1,
    });
    if (res.error || !res.category) {
      toast({ title: 'Category save failed', description: res.error ?? 'Error', variant: 'error' });
      return;
    }
    setCatNameDraft('');
    setCatDescDraft('');
    const refreshed = await livePlatformService.fetchRestaurantMenuAdmin(menuTarget.restaurantId);
    setMenuCats(refreshed.categories);
    if (!dishCategoryId) setDishCategoryId(res.category.id);
    toast({ title: 'Menu category saved', variant: 'success' });
  };

  const handleUploadDishImage = async (files: FileList | null) => {
    if (!files || !files[0] || !menuTarget) return;
    setUploadingDishImg(true);
    const { publicUrl, error } = await uploadRestaurantImage('menu-images', menuTarget.restaurantId, files[0]);
    setUploadingDishImg(false);
    if (error || !publicUrl) {
      toast({ title: 'Food image upload failed', description: error ?? 'Failed', variant: 'error' });
      return;
    }
    setDishImageUrl(publicUrl);
    toast({ title: 'Food photo uploaded to menu-images', variant: 'success' });
  };

  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuTarget || menuTarget.isShowcase || !dishName.trim()) return;
    const priceNum = Number(dishPriceInr);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      toast({ title: 'Enter a valid dish price in INR', variant: 'error' });
      return;
    }
    setDishSaving(true);
    const res = await livePlatformService.upsertMenuItemAdmin(menuTarget.restaurantId, {
      ...(editingItemId ? { id: editingItemId } : {}),
      category_id: dishCategoryId || null,
      name: dishName.trim(),
      description: dishDesc.trim() || null,
      priceInr: priceNum,
      image_url: dishImageUrl.trim() || null,
      dietary: dishDietary,
      is_available: dishAvailable,
      is_featured: dishFeatured,
      sort_order: menuItems.length + 1,
    });
    setDishSaving(false);
    if (res.error) {
      toast({ title: 'Could not save dish', description: res.error, variant: 'error' });
      return;
    }
    setEditingItemId(null);
    setDishName('');
    setDishDesc('');
    setDishPriceInr('450');
    setDishImageUrl('');
    setDishAvailable(true);
    setDishFeatured(false);
    const refreshed = await livePlatformService.fetchRestaurantMenuAdmin(menuTarget.restaurantId);
    setMenuItems(refreshed.items);
    toast({ title: 'Dish saved to live catalog', variant: 'success' });
  };

  const downloadCsvTemplate = () => {
    const template = [
      'name,brand_name,property_category,restaurant_type,cuisine_types,price_range,city,state,district,area,address,pin_code,phone,email,website_url,latitude,longitude,google_place_id,table_capacity,description',
      '"Coromandel Heritage Stay","Independent","Heritage Hotel & Dining","Fine Dining","Chettinad|Coastal Indian","₹₹₹","Chennai","Tamil Nadu","Chennai","Mylapore","42 Luz Church Road, Mylapore, Chennai","600004","+914424981234","concierge@example.in","https://example.in",13.0368,80.2676,"",64,"Heritage South Indian dining sanctuary in Mylapore."',
    ].join('\n');
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'restora-hotels-import-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    setCsvReport(null);
    const text = await file.text();
    setCsvPreviewRows(parseHotelCsv(text));
  };

  const handleRunCsvImport = async () => {
    if (csvPreviewRows.length === 0) return;
    setImportingCsv(true);
    const res = await livePlatformService.importHotelsBatchCsv(csvPreviewRows);
    setImportingCsv(false);
    setCsvReport(res);
    toast({
      title: `CSV Import Complete: ${res.importedCount} queued`,
      description: `${res.skippedDuplicates} duplicates skipped · Imported rows remain drafts until verified.`,
      variant: res.errors.length > 0 ? 'warning' : 'success',
    });
    await loadListings();
  };

  return (
    <div className="space-y-6" data-testid="admin-hotel-management-panel">
      {/* KPI Statistics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <GlassStatCard
          label="Total Listings"
          numericValue={metrics.total}
          sublabel={`${metrics.adminManagedCount} Admin · ${metrics.total - metrics.adminManagedCount} Showcase`}
          icon={<Building2 className="h-5 w-5" />}
        />
        <GlassStatCard
          label="Hotels"
          numericValue={metrics.hotelsCount}
          sublabel="Luxury stays & dining"
          icon={<Building2 className="h-5 w-5" />}
        />
        <GlassStatCard
          label="Restaurants"
          numericValue={metrics.restaurantsCount}
          sublabel="Standalone & venue dining"
          icon={<Utensils className="h-5 w-5" />}
        />
        <GlassStatCard
          label="Published"
          numericValue={metrics.publishedCount}
          sublabel="Live on discovery"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <GlassStatCard
          label="Draft / Unpublished"
          numericValue={metrics.draftCount}
          sublabel="Hidden from customers"
          icon={<Store className="h-5 w-5" />}
        />
        <GlassStatCard
          label="Featured / Recent"
          numericValue={metrics.featuredCount}
          sublabel={`${metrics.recentCount} added in 7d`}
          icon={<Sparkles className="h-5 w-5" />}
        />
      </div>

      {/* Main Toolbar & Table */}
      <GlassCard variant="strong" className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Hotel &amp; Restaurant Management (RESTORA Showcase + Live Supabase)
            </h2>
            <p className="text-xs text-[var(--role-text-muted)]">
              Create, verify, publish, feature, and manage menus for hotels and standalone
              restaurants in Supabase. Recovered RESTORA Showcase properties remain protected.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CrystalSecondaryButton
              size="sm"
              leftIcon={<FileSpreadsheet className="h-3.5 w-3.5" />}
              onClick={() => {
                setCsvReport(null);
                setCsvPreviewRows([]);
                setCsvFileName('');
                setCsvOpen(true);
              }}
            >
              CSV Import
            </CrystalSecondaryButton>
            <CrystalSecondaryButton
              size="sm"
              leftIcon={<Utensils className="h-3.5 w-3.5" />}
              onClick={() => openCreateModal('restaurant')}
              data-testid="admin-add-restaurant-btn"
            >
              Add Restaurant
            </CrystalSecondaryButton>
            <CrystalPrimaryButton
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => openCreateModal('hotel')}
              data-testid="admin-add-hotel-btn"
            >
              Add Hotel
            </CrystalPrimaryButton>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6F4E37]/60" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search listing, city, PIN, cuisine..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/10 text-xs outline-none focus:border-[#6F4E37]"
            />
          </div>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as typeof sourceFilter)}
            className="px-3 py-2 rounded-xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/10 text-xs font-semibold outline-none"
          >
            <option value="all">Source: All (Showcase + Demo + Admin)</option>
            <option value="demo_seed">DEMO Records (Supabase · 2 Seeded)</option>
            <option value="admin_starter">ADMIN-STYLE STARTER Data (To Adopt)</option>
            <option value="admin">Admin-Managed (Supabase)</option>
            <option value="showcase">RESTORA Showcase (Protected)</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)}
            className="px-3 py-2 rounded-xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/10 text-xs font-semibold outline-none"
          >
            <option value="all">Listing Type: All</option>
            <option value="hotel">Hotels &amp; Resorts</option>
            <option value="restaurant">Standalone Restaurants</option>
          </select>
          <select
            value={pubFilter}
            onChange={(e) => setPubFilter(e.target.value as typeof pubFilter)}
            className="px-3 py-2 rounded-xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/10 text-xs font-semibold outline-none"
          >
            <option value="all">Status: All</option>
            <option value="published">Published (Live)</option>
            <option value="draft">Draft</option>
            <option value="unpublished">Unpublished</option>
            <option value="featured">Featured Only</option>
          </select>
        </div>

        {/* Listings Table */}
        {loading ? (
          <div className="py-10 text-center text-xs text-[var(--role-text-muted)]">
            Loading Supabase Admin listings &amp; restored RESTORA Showcase...
          </div>
        ) : filteredListings.length === 0 ? (
          <div
            className="p-8 rounded-2xl border border-dashed border-[#6F4E37]/25 bg-[#E6E0F0]/20 text-center space-y-3"
            data-testid="admin-hotels-empty-state"
          >
            <Building2 className="h-8 w-8 mx-auto text-[#6F4E37]/60" />
            <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
              No listings match your active search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#6F4E37]/15 dark:border-white/15 text-[11px] uppercase tracking-wider text-[var(--role-text-muted)]">
                  <th className="py-3 pr-4 font-bold">Listing &amp; Source</th>
                  <th className="py-3 px-3 font-bold">Location</th>
                  <th className="py-3 px-3 font-bold">Category &amp; Cuisine</th>
                  <th className="py-3 px-3 font-bold">Status</th>
                  <th className="py-3 pl-3 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/10">
                {filteredListings.map((item) => {
                  const isPublished = item.publicationStatus === 'published' && item.isActive;
                  const isShowcase = item.sourceType === 'showcase';

                  return (
                    <tr
                      key={`${item.sourceType}-${item.listingType}-${item.id}`}
                      className="hover:bg-[#E6E0F0]/25 dark:hover:bg-white/5 transition-colors align-top"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-start gap-3">
                          {item.coverImageUrl ? (
                            <img
                              src={item.coverImageUrl}
                              alt={item.name}
                              className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/50"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-[#6F4E37]/10 flex items-center justify-center shrink-0">
                              {item.listingType === 'hotel' ? (
                                <Building2 className="h-5 w-5 text-[#6F4E37]" />
                              ) : (
                                <Utensils className="h-5 w-5 text-[#6F4E37]" />
                              )}
                            </div>
                          )}
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                                {item.name}
                              </p>
                              {item.isFeatured && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-extrabold uppercase inline-flex items-center gap-0.5">
                                  <Star className="h-2.5 w-2.5 fill-amber-600 text-amber-600" /> Featured
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                  item.originKind === 'demo'
                                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                    : item.originKind === 'admin_starter'
                                    ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                                    : isShowcase
                                    ? 'bg-[#E6E0F0] text-[#4A3323]'
                                    : 'bg-[#6F4E37] text-white'
                                }`}
                              >
                                {item.originKind === 'demo'
                                  ? 'DEMO · Supabase'
                                  : item.originKind === 'admin_starter'
                                  ? 'ADMIN-STYLE STARTER'
                                  : isShowcase
                                  ? 'Showcase · Protected'
                                  : 'Admin · Verified'}
                              </span>
                              <span className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-white/10 border border-[#6F4E37]/20 text-[10px] font-bold uppercase">
                                {item.listingType}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-semibold">
                          {item.city}, {item.state}
                        </p>
                        <p className="text-[11px] text-[var(--role-text-muted)] max-w-[200px] truncate">
                          {item.address || '—'}
                        </p>
                        {item.latitude !== null && item.longitude !== null && (
                          <p className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300">
                            {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-semibold">
                          {item.category} · {item.priceLabel}
                        </p>
                        <p className="text-[11px] text-[var(--role-text-muted)] max-w-[180px] truncate">
                          {item.cuisineLabel}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 space-y-1">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase ${
                            isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.publicationStatus}
                        </span>
                        <span className="ml-1 inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase bg-neutral-100 text-neutral-800">
                          {item.verificationStatus}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewListing(item)}
                            className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-white/10 border border-[#6F4E37]/20 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#E6E0F0]/50 cursor-pointer"
                          >
                            <Eye className="h-3 w-3" /> Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => void openMenuManager(item)}
                            className="px-2.5 py-1 rounded-lg bg-[#E6E0F0]/70 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0] text-[11px] font-bold inline-flex items-center gap-1 hover:bg-[#E6E0F0] cursor-pointer"
                          >
                            <Utensils className="h-3 w-3" /> Menu
                          </button>
                          {!isShowcase ? (
                            <>
                              {item.originKind === 'admin_starter' && (
                                <button
                                  type="button"
                                  onClick={() => void handleAdoptStarter(item)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 hover:bg-emerald-700 cursor-pointer"
                                  title="Review and adopt this Admin-Style Starter record as verified Admin data"
                                >
                                  <CheckCircle2 className="h-3 w-3" /> Adopt Starter
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-white/10 border border-[#6F4E37]/20 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#E6E0F0]/50 cursor-pointer"
                              >
                                <Edit3 className="h-3 w-3" /> Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleToggleFeatured(item)}
                                className="px-2 py-1 rounded-lg bg-white/80 dark:bg-white/10 border border-[#6F4E37]/20 text-[11px] font-semibold cursor-pointer"
                                title={item.isFeatured ? 'Unfeature' : 'Feature Listing'}
                              >
                                <Star
                                  className={`h-3.5 w-3.5 ${
                                    item.isFeatured ? 'fill-amber-500 text-amber-500' : 'text-[#6F4E37]'
                                  }`}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleTogglePublish(item)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                  isPublished
                                    ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                                    : 'crystal-mocha-surface text-white'
                                }`}
                              >
                                {isPublished ? 'Unpublish' : 'Publish'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(item)}
                                className="px-2 py-1 rounded-lg bg-rose-100 text-rose-800 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-rose-200 cursor-pointer"
                                title="Delete Admin Listing"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </>
                          ) : (
                            <span
                              className="px-2.5 py-1 rounded-lg bg-neutral-100 text-neutral-600 text-[10px] font-semibold inline-flex items-center gap-1"
                              title="Showcase records are protected from Admin edits or accidental deletion"
                            >
                              <Lock className="h-3 w-3" /> Protected
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap justify-end gap-2 mt-1.5 text-[10px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                          <Link
                            to={`/direction?selected=${encodeURIComponent(item.name)}`}
                            className="hover:underline inline-flex items-center gap-0.5"
                          >
                            <Globe className="h-2.5 w-2.5" /> Direction
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>

      {/* UNIFIED ADD / EDIT LISTING MODAL (HOTEL OR STANDALONE RESTAURANT) */}
      <GlassModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={
          form.id
            ? `Edit ${form.listingType === 'hotel' ? 'Hotel' : 'Restaurant'}: ${form.name}`
            : `Add New ${form.listingType === 'hotel' ? 'Hotel' : 'Standalone Restaurant'}`
        }
        subtitle="Persists directly to Supabase PostgreSQL & Storage with automatic customer discovery synchronization."
        maxWidthClass="max-w-4xl"
      >
        <form onSubmit={handleSaveListing} className="space-y-6 max-h-[76vh] overflow-y-auto pr-1">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 text-xs font-semibold flex items-center gap-2">
              <XCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Listing Type Toggle (for new listings) */}
          {!form.id && (
            <div className="flex flex-wrap gap-2 p-3 rounded-2xl bg-[#E6E0F0]/40 border border-[#6F4E37]/15 text-xs">
              <span className="font-bold text-[#4A3323] self-center mr-2">Listing Type:</span>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, listingType: 'hotel', property_category: 'Luxury Hotel & Dining' }))}
                className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                  form.listingType === 'hotel' ? 'crystal-mocha-surface text-white' : 'bg-white/80 text-[#4A3323]'
                }`}
              >
                <Building2 className="h-3.5 w-3.5" /> Hotel (with optional Dining Room)
              </button>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, listingType: 'restaurant', property_category: 'Fine Dining' }))}
                className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                  form.listingType === 'restaurant' ? 'crystal-mocha-surface text-white' : 'bg-white/80 text-[#4A3323]'
                }`}
              >
                <Utensils className="h-3.5 w-3.5" /> Standalone Restaurant
              </button>
            </div>
          )}

          {/* 1. Basic Info */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37]">
              1. Basic Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Listing Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder={form.listingType === 'hotel' ? 'e.g., Taj Coromandel' : 'e.g., Southern Spice'}
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Brand / Group Name</label>
                <input
                  value={form.brand_name}
                  onChange={(e) => setForm((p) => ({ ...p, brand_name: e.target.value }))}
                  placeholder="e.g., IHCL / Independent"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Category</label>
                <select
                  value={form.property_category}
                  onChange={(e) => setForm((p) => ({ ...p, property_category: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                >
                  {PROPERTY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold block mb-1">Cuisine Types (comma separated)</label>
                <input
                  value={form.cuisine_types_text}
                  onChange={(e) => setForm((p) => ({ ...p, cuisine_types_text: e.target.value }))}
                  placeholder="Chettinad, South Indian, Seafood, Continental"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Price Range (INR Tier)</label>
                <select
                  value={form.price_range}
                  onChange={(e) => setForm((p) => ({ ...p, price_range: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                >
                  {PRICE_RANGES.map((pr) => (
                    <option key={pr} value={pr}>
                      {pr}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Contact Number (+91)</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Contact Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  placeholder="concierge@property.in"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Official Website</label>
                <input
                  value={form.website_url}
                  onChange={(e) => setForm((p) => ({ ...p, website_url: e.target.value }))}
                  placeholder="https://www.property.in"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="font-semibold block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe ambiance, culinary heritage, and signature highlights..."
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
            </div>
          </div>

          {/* 2. Location */}
          <div className="space-y-3 pt-2 border-t border-[#6F4E37]/15">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37]">
              2. Location &amp; Google Maps Coordinates
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Country</label>
                <input
                  value={form.country}
                  onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">State / Union Territory *</label>
                <select
                  required
                  value={form.state}
                  onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                >
                  {INDIA_STATES_AND_UTS.map((s) => (
                    <option key={s.stateCode} value={s.state}>
                      {s.state} {s.isUnionTerritory ? '(UT)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">City *</label>
                <input
                  required
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                  placeholder="e.g., Chennai"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Locality / Area</label>
                <input
                  value={form.area}
                  onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
                  placeholder="e.g., Nungambakkam"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">6-Digit PIN Code</label>
                <input
                  value={form.pin_code}
                  onChange={(e) => setForm((p) => ({ ...p, pin_code: e.target.value }))}
                  maxLength={6}
                  placeholder="600034"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Google Maps Place ID</label>
                <input
                  value={form.google_place_id}
                  onChange={(e) => setForm((p) => ({ ...p, google_place_id: e.target.value }))}
                  placeholder="ChIJ..."
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="font-semibold block mb-1">Full Address</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Street, Landmark, Locality"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Latitude</label>
                <input
                  value={form.latitude}
                  onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
                  placeholder="13.0604"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Longitude</label>
                <input
                  value={form.longitude}
                  onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
                  placeholder="80.2496"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
            </div>
          </div>

          {/* 3. Media */}
          <div className="space-y-3 pt-2 border-t border-[#6F4E37]/15">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37]">
              3. Media &amp; Menu Document (Supabase Storage)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Main Cover Image URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    value={form.cover_image_url}
                    onChange={(e) => setForm((p) => ({ ...p, cover_image_url: e.target.value }))}
                    placeholder="https://..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                  />
                  <label className="px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-[#E6E0F0]/50 cursor-pointer font-semibold inline-flex items-center gap-1 shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingKey === 'cover' ? '...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => void handleStorageUpload('cover', e.target.files)}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="font-semibold block mb-1">Logo URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    value={form.logo_url}
                    onChange={(e) => setForm((p) => ({ ...p, logo_url: e.target.value }))}
                    placeholder="https://..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                  />
                  <label className="px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-[#E6E0F0]/50 cursor-pointer font-semibold inline-flex items-center gap-1 shrink-0">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingKey === 'logo' ? '...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => void handleStorageUpload('logo', e.target.files)}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="font-semibold block mb-1">Menu Image / Menu PDF</label>
                <div className="flex gap-2">
                  <input
                    value={form.menu_document_url}
                    onChange={(e) => setForm((p) => ({ ...p, menu_document_url: e.target.value }))}
                    placeholder="https://.../menu.pdf"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                  />
                  <label className="px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-[#E6E0F0]/50 cursor-pointer font-semibold inline-flex items-center gap-1 shrink-0">
                    <FileText className="h-3.5 w-3.5" />
                    {uploadingKey === 'menu_doc' ? '...' : 'File'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      className="hidden"
                      onChange={(e) => void handleStorageUpload('menu_doc', e.target.files)}
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              {GALLERY_BUCKET_KEYS.map((cat) => (
                <div key={cat.key} className="p-3 rounded-xl border border-[#6F4E37]/15 bg-white/50 dark:bg-white/5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold flex items-center gap-1">
                      <ImageIcon className="h-3.5 w-3.5 text-[#6F4E37]" />
                      {cat.label} ({form.gallery_categories[cat.key].length})
                    </span>
                    <label className="px-2 py-1 rounded-lg bg-[#6F4E37] text-white cursor-pointer text-[10px] font-bold">
                      {uploadingKey === cat.key ? 'Uploading...' : '+ Upload'}
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => void handleStorageUpload(cat.key, e.target.files)}
                      />
                    </label>
                  </div>
                  {form.gallery_categories[cat.key].length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {form.gallery_categories[cat.key].map((url, idx) => (
                        <div key={`${url}-${idx}`} className="relative group">
                          <img src={url} alt={cat.label} loading="lazy" className="w-10 h-10 rounded-lg object-cover border" />
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                gallery_categories: {
                                  ...prev.gallery_categories,
                                  [cat.key]: prev.gallery_categories[cat.key].filter((_, i) => i !== idx),
                                },
                              }))
                            }
                            className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-bold"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 4. Restaurant Details & Publishing */}
          <div className="space-y-3 pt-2 border-t border-[#6F4E37]/15">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37]">
              4. Operating Details &amp; Publishing Controls
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Opening Time</label>
                <input
                  type="time"
                  value={form.open_time}
                  onChange={(e) => setForm((p) => ({ ...p, open_time: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Closing Time</label>
                <input
                  type="time"
                  value={form.close_time}
                  onChange={(e) => setForm((p) => ({ ...p, close_time: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Seating Capacity (Seats)</label>
                <input
                  type="number"
                  min={0}
                  value={form.table_capacity}
                  onChange={(e) => setForm((p) => ({ ...p, table_capacity: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {DINING_SERVICES.map((srv) => {
                const active = form.dining_services.includes(srv);
                return (
                  <button
                    type="button"
                    key={srv}
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        dining_services: active
                          ? p.dining_services.filter((s) => s !== srv)
                          : [...p.dining_services, srv],
                      }))
                    }
                    className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                      active ? 'bg-[#6F4E37] text-white' : 'bg-white/60 border border-[#6F4E37]/20'
                    }`}
                  >
                    {srv}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Amenities (comma separated)</label>
                <input
                  value={form.amenities_text}
                  onChange={(e) => setForm((p) => ({ ...p, amenities_text: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Special Facilities (comma separated)</label>
                <input
                  value={form.special_facilities_text}
                  onChange={(e) => setForm((p) => ({ ...p, special_facilities_text: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Admin Verification Status</label>
                <select
                  value={form.verification_status}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      verification_status: e.target.value as ListingFormState['verification_status'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                >
                  <option value="verified">Verified</option>
                  <option value="pending">Pending Review</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1">Publication Status</label>
                <select
                  value={form.publication_status}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      publication_status: e.target.value as ListingFormState['publication_status'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                >
                  <option value="published">Published (Live Discovery)</option>
                  <option value="draft">Draft (Admin Only)</option>
                  <option value="unpublished">Unpublished</option>
                </select>
              </div>
              <div className="flex flex-col justify-center gap-2 pt-2">
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_featured}
                    onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))}
                  />
                  Featured Listing
                </label>
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.accepting_reservations}
                    onChange={(e) => setForm((p) => ({ ...p, accepting_reservations: e.target.checked }))}
                  />
                  Tables Available for Booking
                </label>
                {form.listingType === 'hotel' && (
                  <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.syncLinkedRestaurant}
                      onChange={(e) => setForm((p) => ({ ...p, syncLinkedRestaurant: e.target.checked }))}
                    />
                    Sync Linked Dining Room &amp; Tables
                  </label>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#6F4E37]/15">
            <CrystalSecondaryButton type="button" size="sm" onClick={() => setEditorOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit" size="sm" disabled={saving}>
              {saving ? 'Saving to Supabase...' : form.id ? 'Save Changes' : 'Create Listing'}
            </CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>

      {/* MENU MANAGEMENT MODAL */}
      <GlassModal
        open={Boolean(menuTarget)}
        onClose={() => setMenuTarget(null)}
        title={`Menu Catalogue: ${menuTarget?.listingName ?? ''}`}
        subtitle={
          menuTarget?.isShowcase
            ? 'RESTORA Showcase Menu (Read-Only Reference Catalogue)'
            : 'Add categories, food items, INR prices, photography, and availability in live Supabase.'
        }
        maxWidthClass="max-w-3xl"
      >
        {menuTarget && (
          <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1 text-xs">
            {menuLoading ? (
              <p className="py-6 text-center text-[var(--role-text-muted)]">Loading menu from Supabase...</p>
            ) : (
              <>
                {!menuTarget.isShowcase && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Category Form */}
                    <form onSubmit={handleAddMenuCategory} className="p-3.5 rounded-2xl border border-[#6F4E37]/20 bg-white/65 dark:bg-white/5 space-y-2.5">
                      <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        1. Add Menu Category
                      </p>
                      <input
                        required
                        value={catNameDraft}
                        onChange={(e) => setCatNameDraft(e.target.value)}
                        placeholder="Category (e.g., Starters, Chettinad Mains)"
                        className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80"
                      />
                      <input
                        value={catDescDraft}
                        onChange={(e) => setCatDescDraft(e.target.value)}
                        placeholder="Short category subtitle (optional)"
                        className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80"
                      />
                      <CrystalSecondaryButton type="submit" size="sm">
                        + Save Category
                      </CrystalSecondaryButton>
                    </form>

                    {/* Dish Form */}
                    <form onSubmit={handleSaveMenuItem} className="p-3.5 rounded-2xl border border-[#6F4E37]/20 bg-white/65 dark:bg-white/5 space-y-2.5">
                      <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        2. {editingItemId ? 'Edit Dish Item' : 'Add Food Item'}
                      </p>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          required
                          value={dishName}
                          onChange={(e) => setDishName(e.target.value)}
                          placeholder="Dish Name *"
                          className="col-span-2 px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80"
                        />
                        <select
                          value={dishCategoryId}
                          onChange={(e) => setDishCategoryId(e.target.value)}
                          className="px-2.5 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80"
                        >
                          <option value="">Uncategorized</option>
                          {menuCats.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min={1}
                          required
                          value={dishPriceInr}
                          onChange={(e) => setDishPriceInr(e.target.value)}
                          placeholder="Price (INR ₹)"
                          className="px-2.5 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80"
                        />
                        <select
                          value={dishDietary}
                          onChange={(e) => setDishDietary(e.target.value as 'veg' | 'non_veg' | 'vegan')}
                          className="px-2.5 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80"
                        >
                          <option value="veg">Vegetarian</option>
                          <option value="non_veg">Non-Vegetarian</option>
                          <option value="vegan">Vegan</option>
                        </select>
                        <label className="px-2.5 py-2 rounded-xl border border-[#6F4E37]/25 bg-[#E6E0F0]/50 cursor-pointer font-semibold inline-flex items-center justify-center gap-1">
                          <Upload className="h-3.5 w-3.5" />
                          {uploadingDishImg ? 'Uploading...' : dishImageUrl ? 'Image Set' : 'Food Image'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => void handleUploadDishImage(e.target.files)}
                          />
                        </label>
                      </div>
                      <input
                        value={dishDesc}
                        onChange={(e) => setDishDesc(e.target.value)}
                        placeholder="Dish description & key ingredients"
                        className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex gap-3">
                          <label className="inline-flex items-center gap-1 font-semibold">
                            <input
                              type="checkbox"
                              checked={dishAvailable}
                              onChange={(e) => setDishAvailable(e.target.checked)}
                            />
                            Available
                          </label>
                          <label className="inline-flex items-center gap-1 font-semibold">
                            <input
                              type="checkbox"
                              checked={dishFeatured}
                              onChange={(e) => setDishFeatured(e.target.checked)}
                            />
                            Featured Dish
                          </label>
                        </div>
                        <CrystalPrimaryButton type="submit" size="sm" disabled={dishSaving}>
                          {dishSaving ? 'Saving...' : editingItemId ? 'Update Dish' : '+ Add Dish'}
                        </CrystalPrimaryButton>
                      </div>
                    </form>
                  </div>
                )}

                {/* Existing Menu Items */}
                <div className="space-y-2">
                  <h4 className="font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
                    Categories ({menuCats.length}) &amp; Dishes ({menuItems.length})
                  </h4>
                  {menuItems.length === 0 ? (
                    <p className="p-4 rounded-xl border border-dashed text-center text-[var(--role-text-muted)]">
                      No dishes added yet. Create a category and add dishes above.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#6F4E37]/10 border rounded-2xl overflow-hidden bg-white/60 dark:bg-white/5">
                      {menuItems.map((dish) => {
                        const catName = menuCats.find((c) => c.id === dish.category_id)?.name ?? 'General';
                        return (
                          <div key={dish.id} className="p-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              {dish.image_url ? (
                                <img
                                  src={dish.image_url}
                                  alt={dish.name}
                                  className="w-10 h-10 rounded-lg object-cover shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-[#E6E0F0]/70 flex items-center justify-center shrink-0">
                                  <Utensils className="h-4 w-4 text-[#6F4E37]" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-bold truncate">
                                  {dish.name}{' '}
                                  <span className="font-mono text-[#6F4E37]">
                                    · ₹{Math.round(dish.price_cents / 100)}
                                  </span>
                                </p>
                                <p className="text-[11px] text-[var(--role-text-muted)] truncate">
                                  {catName} · {dish.dietary === 'veg' ? 'Veg' : dish.dietary === 'vegan' ? 'Vegan' : 'Non-Veg'}
                                  {dish.is_featured ? ' · Featured' : ''}
                                  {!dish.is_available ? ' · Unavailable' : ''}
                                </p>
                              </div>
                            </div>
                            {!menuTarget.isShowcase && (
                              <div className="flex gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingItemId(dish.id);
                                    setDishName(dish.name);
                                    setDishDesc(dish.description ?? '');
                                    setDishPriceInr(String(Math.round(dish.price_cents / 100)));
                                    setDishCategoryId(dish.category_id ?? '');
                                    setDishDietary(dish.dietary);
                                    setDishImageUrl(dish.image_url ?? '');
                                    setDishAvailable(dish.is_available);
                                    setDishFeatured(dish.is_featured);
                                  }}
                                  className="px-2 py-1 rounded bg-white border text-[11px] font-semibold cursor-pointer"
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await livePlatformService.deleteMenuItemAdmin(dish.id);
                                    const refreshed = await livePlatformService.fetchRestaurantMenuAdmin(menuTarget.restaurantId);
                                    setMenuItems(refreshed.items);
                                    toast({ title: 'Dish removed', variant: 'info' });
                                  }}
                                  className="px-2 py-1 rounded bg-rose-100 text-rose-800 text-[11px] font-semibold cursor-pointer"
                                >
                                  Delete
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </GlassModal>

      {/* PREVIEW LISTING MODAL */}
      <GlassModal
        open={Boolean(previewListing)}
        onClose={() => setPreviewListing(null)}
        title={previewListing?.name ?? 'Listing Preview'}
        subtitle={
          previewListing
            ? `${previewListing.listingType.toUpperCase()} · ${previewListing.city}, ${previewListing.state} · ${
                previewListing.sourceType === 'showcase' ? 'RESTORA Showcase' : 'Admin Supabase'
              }`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {previewListing && (
          <div className="space-y-4 text-xs">
            {previewListing.coverImageUrl && (
              <img
                src={previewListing.coverImageUrl}
                alt={previewListing.name}
                className="w-full h-52 rounded-2xl object-cover border border-white/40"
              />
            )}
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-white/60 dark:bg-white/5 border border-[#6F4E37]/15">
              <div>
                <p className="font-bold flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#6F4E37]" /> Location
                </p>
                <p className="text-[var(--role-text-muted)] mt-0.5">
                  {previewListing.address || `${previewListing.city}, ${previewListing.state}`}
                </p>
              </div>
              <div>
                <p className="font-bold flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#6F4E37]" /> Category &amp; Status
                </p>
                <p className="text-[var(--role-text-muted)] mt-0.5">
                  {previewListing.category} · {previewListing.publicationStatus} ({previewListing.verificationStatus})
                </p>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Link
                to={
                  previewListing.listingType === 'hotel'
                    ? `/hotels/${previewListing.slug || previewListing.id}`
                    : `/restaurant/${previewListing.slug || previewListing.id}`
                }
              >
                <CrystalPrimaryButton size="sm">Open Customer Page</CrystalPrimaryButton>
              </Link>
              <Link to={`/direction?selected=${encodeURIComponent(previewListing.name)}`}>
                <CrystalSecondaryButton size="sm">View on Direction Map</CrystalSecondaryButton>
              </Link>
            </div>
          </div>
        )}
      </GlassModal>

      {/* DELETE CONFIRMATION MODAL */}
      <GlassModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Confirm Permanent Listing Deletion"
        subtitle="Only Admin-managed Supabase listings can be deleted; RESTORA Showcase listings remain protected."
        maxWidthClass="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4 text-xs">
            <p>
              Are you sure you want to permanently remove <strong>{deleteTarget.name}</strong> (
              {deleteTarget.city}, {deleteTarget.state})?
            </p>
            <div className="flex justify-end gap-2">
              <CrystalSecondaryButton size="sm" onClick={() => setDeleteTarget(null)}>
                Cancel
              </CrystalSecondaryButton>
              <CrystalPrimaryButton
                size="sm"
                onClick={() => void confirmDeleteListing()}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Confirm Delete'}
              </CrystalPrimaryButton>
            </div>
          </div>
        )}
      </GlassModal>

      {/* CSV DIRECTORY IMPORT MODAL */}
      <GlassModal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        title="Authorized Indian Directory CSV Import"
        subtitle="Validates 6-digit Indian PIN codes, prevents duplicates by Google Place ID or address, and stages records as drafts until reviewed."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#E6E0F0]/35 border border-[#6F4E37]/20">
            <div>
              <p className="font-bold">1. Prepare Authorized CSV Directory</p>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                Supports `name`, `city`, `state`, `pin_code`, `address`, `phone`, `latitude`,
                `longitude`, `google_place_id`.
              </p>
            </div>
            <CrystalSecondaryButton
              size="sm"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={downloadCsvTemplate}
            >
              Download Template
            </CrystalSecondaryButton>
          </div>

          <div>
            <label className="font-bold block mb-1.5">2. Upload CSV File</label>
            <input type="file" accept=".csv,text/csv" onChange={(e) => void handleCsvFileSelect(e)} className="block w-full text-xs" />
            {csvFileName && (
              <p className="text-[11px] text-[#6F4E37] mt-1 font-semibold">
                Loaded {csvFileName}: {csvPreviewRows.length} row(s) detected.
              </p>
            )}
          </div>

          {csvPreviewRows.length > 0 && (
            <div className="max-h-48 overflow-y-auto border border-[#6F4E37]/15 rounded-xl p-2 bg-white/60 dark:bg-white/5">
              <table className="w-full text-left text-[11px]">
                <thead>
                  <tr className="border-b border-[#6F4E37]/15 font-bold">
                    <th className="py-1 pr-2">Name</th>
                    <th className="py-1 px-2">City</th>
                    <th className="py-1 px-2">State</th>
                    <th className="py-1 px-2">PIN</th>
                  </tr>
                </thead>
                <tbody>
                  {csvPreviewRows.slice(0, 20).map((r, i) => (
                    <tr key={`${r.name}-${i}`} className="border-b border-[#6F4E37]/5">
                      <td className="py-1 pr-2 font-semibold">{r.name}</td>
                      <td className="py-1 px-2">{r.city}</td>
                      <td className="py-1 px-2">{r.state}</td>
                      <td className="py-1 px-2 font-mono">{r.pin_code || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {csvReport && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-1">
              <p className="font-bold">
                Imported: {csvReport.importedCount} · Duplicates Skipped: {csvReport.skippedDuplicates}
              </p>
              {csvReport.errors.length > 0 && (
                <ul className="list-disc pl-4 text-rose-700">
                  {csvReport.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <CrystalSecondaryButton size="sm" onClick={() => setCsvOpen(false)}>
              Close
            </CrystalSecondaryButton>
            <CrystalPrimaryButton
              size="sm"
              disabled={csvPreviewRows.length === 0 || importingCsv}
              onClick={() => void handleRunCsvImport()}
            >
              {importingCsv ? 'Importing...' : `Import ${csvPreviewRows.length} Draft Rows`}
            </CrystalPrimaryButton>
          </div>
        </div>
      </GlassModal>
    </div>
  );
};
