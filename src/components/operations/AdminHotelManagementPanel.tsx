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
  Globe,
  Image as ImageIcon,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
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
import { normalizeToE164Phone } from '../../lib/indianPhone';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { uploadRestaurantImage } from '../../services/storageService';
import {
  livePlatformService,
  type AdminHotelUpsertInput,
  type CsvHotelImportRow,
  type LiveHotelRow,
} from '../../services/livePlatformService';

const PROPERTY_CATEGORIES = [
  'Luxury Hotel & Dining',
  'Heritage Palace',
  'Premium Resort',
  'Boutique Hotel',
  'Fine Dining Restaurant',
  'Family Restaurant',
  'Cafe & Bakery',
  'Seafood & Coastal',
];

const RESTAURANT_TYPES = [
  'Hotel Flagship Dining',
  'Fine Dining',
  'Casual Dining',
  'Signature Lounge & Bar',
  'Heritage Courtyard',
  'All-Day Brasserie',
  'Cafe & Patisserie',
];

const PRICE_RANGES = ['₹', '₹₹', '₹₹₹', '₹₹₹₹'];

const WEEKLY_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const DINING_SERVICES = [
  'Dine-in',
  'Table Reservations',
  'Private Dining',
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

interface HotelFormState {
  id?: string;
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

const INITIAL_FORM_STATE = (): HotelFormState => ({
  name: '',
  brand_name: '',
  slug: '',
  property_category: PROPERTY_CATEGORIES[0],
  restaurant_type: RESTAURANT_TYPES[0],
  cuisine_types_text: 'South Indian, Coastal Indian, Contemporary Indian',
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
  gallery_categories: EMPTY_GALLERY_CATEGORIES(),
  open_time: '07:00',
  close_time: '23:30',
  operating_days: [...WEEKLY_DAYS],
  dining_services: ['Dine-in', 'Table Reservations'],
  table_capacity: '48',
  accepting_reservations: true,
  amenities_text: 'Valet Parking, Wi-Fi, Air Conditioning, Private Dining',
  special_facilities_text: 'Wheelchair Access, Family Friendly, Sommelier Service',
  verification_status: 'verified',
  publication_status: 'published',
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

export const AdminHotelManagementPanel: React.FC = () => {
  const { toast } = useToast();
  const channelSuffix = useId().replace(/[^a-zA-Z0-9]/g, '');

  const [hotels, setHotels] = useState<LiveHotelRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [pubFilter, setPubFilter] = useState<'all' | 'published' | 'draft' | 'unpublished'>('all');
  const [verifyFilter, setVerifyFilter] = useState<'all' | 'verified' | 'pending' | 'rejected'>('all');

  const [editorOpen, setEditorOpen] = useState(false);
  const [form, setForm] = useState<HotelFormState>(INITIAL_FORM_STATE);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [previewHotel, setPreviewHotel] = useState<LiveHotelRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LiveHotelRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [csvOpen, setCsvOpen] = useState(false);
  const [csvPreviewRows, setCsvPreviewRows] = useState<CsvHotelImportRow[]>([]);
  const [csvFileName, setCsvFileName] = useState<string>('');
  const [importingCsv, setImportingCsv] = useState(false);
  const [csvReport, setCsvReport] = useState<{
    importedCount: number;
    skippedDuplicates: number;
    errors: string[];
  } | null>(null);

  const loadHotels = useCallback(async () => {
    setLoading(true);
    const list = await livePlatformService.fetchAllHotelsAdmin();
    setHotels(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadHotels();
  }, [loadHotels]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const channel = supabase
      .channel(`admin-hotels-sync-${channelSuffix}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'hotels' }, () => {
        void loadHotels();
      })
      .subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
  }, [channelSuffix, loadHotels]);

  const metrics = useMemo(() => {
    const published = hotels.filter(
      (h) => h.status === 'approved' && (h.publication_status ?? 'published') === 'published' && h.is_active !== false
    ).length;
    const pending = hotels.filter((h) => (h.verification_status ?? h.status) === 'pending').length;
    const inactiveOrDraft = hotels.filter(
      (h) => h.is_active === false || h.publication_status === 'draft' || h.publication_status === 'unpublished'
    ).length;
    const cities = new Set(hotels.map((h) => h.city.trim()).filter(Boolean)).size;
    return {
      total: hotels.length,
      published,
      pending,
      inactiveOrDraft,
      cities,
    };
  }, [hotels]);

  const filteredHotels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hotels.filter((h) => {
      const pub = (h.publication_status ?? (h.status === 'approved' ? 'published' : 'draft')).toLowerCase();
      const ver = (h.verification_status ?? (h.is_verified ? 'verified' : 'pending')).toLowerCase();
      if (pubFilter !== 'all' && pub !== pubFilter) return false;
      if (verifyFilter !== 'all' && ver !== verifyFilter) return false;
      if (
        q &&
        !`${h.name} ${h.brand_name ?? ''} ${h.city} ${h.state} ${h.area ?? ''} ${h.pin_code ?? ''} ${(h.cuisine_types ?? []).join(' ')}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [hotels, pubFilter, searchQuery, verifyFilter]);

  const openCreateModal = () => {
    setForm(INITIAL_FORM_STATE());
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (hotel: LiveHotelRow) => {
    const oh = (hotel.opening_hours ?? {}) as {
      open?: string;
      close?: string;
      days?: string[];
    };
    const sl = (hotel.social_links ?? {}) as Record<string, string>;
    const rawGal = (hotel.gallery_categories ?? {}) as Record<string, string[]>;
    setForm({
      id: hotel.id,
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
      gallery_categories: {
        interior: Array.isArray(rawGal.interior) ? rawGal.interior : [],
        exterior: Array.isArray(rawGal.exterior) ? rawGal.exterior : [],
        dining_area: Array.isArray(rawGal.dining_area) ? rawGal.dining_area : [],
        food: Array.isArray(rawGal.food) ? rawGal.food : [],
        menu: Array.isArray(rawGal.menu) ? rawGal.menu : [],
      },
      open_time: oh.open ?? '07:00',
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
      is_active: hotel.is_active ?? true,
      syncLinkedRestaurant: true,
    });
    setFormError(null);
    setEditorOpen(true);
  };

  const handleStorageUpload = async (
    target: 'cover' | 'logo' | GalleryBucketKey,
    files: FileList | null
  ) => {
    if (!files || files.length === 0) return;
    setUploadingKey(target);
    const propertyFolder = form.id || `draft-${form.city || 'india'}`.toLowerCase().replace(/[^a-z0-9-]/g, '-');

    const uploadedUrls: string[] = [];
    for (const file of Array.from(files)) {
      const { publicUrl, error } = await uploadRestaurantImage('hotel-images', propertyFolder, file);
      if (error || !publicUrl) {
        toast({
          title: 'Image upload failed',
          description: error ?? 'Could not store file in Supabase hotel-images bucket.',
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
        description: 'Stored safely in Supabase Storage (hotel-images).',
        variant: 'success',
      });
    }
    setUploadingKey(null);
  };

  const handleSaveHotel = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!form.name.trim() || !form.city.trim() || !form.state.trim()) {
      setFormError('Hotel / Restaurant Name, State, and City are required.');
      return;
    }

    if (form.pin_code.trim() && !/^\d{6}$/.test(form.pin_code.trim())) {
      setFormError('Indian PIN code must be exactly 6 digits (e.g., 600004).');
      return;
    }

    let normalizedPhone: string | null = form.phone.trim() || null;
    if (normalizedPhone) {
      const check = normalizeToE164Phone(normalizedPhone, '+91');
      if (check.valid && check.e164) {
        normalizedPhone = check.e164;
      }
    }

    const latVal = form.latitude.trim() ? Number(form.latitude.trim()) : null;
    const lngVal = form.longitude.trim() ? Number(form.longitude.trim()) : null;
    if ((latVal !== null && !Number.isFinite(latVal)) || (lngVal !== null && !Number.isFinite(lngVal))) {
      setFormError('Latitude and Longitude must be valid decimal coordinates.');
      return;
    }

    const capVal = Number(form.table_capacity) || 0;

    setSaving(true);
    const derivedStatus: AdminHotelUpsertInput['status'] =
      form.verification_status === 'rejected'
        ? 'rejected'
        : form.verification_status === 'verified' && form.publication_status !== 'draft'
        ? 'approved'
        : 'pending';

    const input: AdminHotelUpsertInput = {
      ...(form.id ? { id: form.id } : {}),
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
      is_active: form.is_active,
      data_source: 'admin_curated',
    };

    const res = await livePlatformService.upsertHotelAdmin(input, {
      syncLinkedRestaurant: form.syncLinkedRestaurant,
    });
    setSaving(false);

    if (res.error || !res.hotel) {
      setFormError(res.error ?? 'Could not save hotel record in Supabase.');
      return;
    }

    toast({
      title: form.id ? 'Property updated in Supabase' : 'Property created in Supabase',
      description:
        res.hotel.publication_status === 'published' && res.hotel.status === 'approved'
          ? `${res.hotel.name} is now live on customer discovery.`
          : `${res.hotel.name} saved as ${res.hotel.publication_status} (${res.hotel.verification_status}).`,
      variant: 'success',
    });
    setEditorOpen(false);
    await loadHotels();
  };

  const handleTogglePublish = async (hotel: LiveHotelRow) => {
    const isCurrentlyPublished =
      hotel.status === 'approved' && (hotel.publication_status ?? 'published') === 'published';

    const res = await livePlatformService.setHotelPublicationAdmin(
      hotel.id,
      isCurrentlyPublished
        ? { publication_status: 'unpublished', status: 'pending' }
        : {
            publication_status: 'published',
            verification_status: 'verified',
            status: 'approved',
            is_active: true,
          }
    );

    if (res.error) {
      toast({ title: 'Publication update failed', description: res.error, variant: 'error' });
      return;
    }

    toast({
      title: isCurrentlyPublished ? 'Hotel unpublished' : 'Hotel verified & published',
      description: `${hotel.name} visibility synchronized across customer discovery.`,
      variant: isCurrentlyPublished ? 'info' : 'success',
    });
    await loadHotels();
  };

  const handleToggleActive = async (hotel: LiveHotelRow) => {
    const nextActive = hotel.is_active === false;
    const res = await livePlatformService.setHotelPublicationAdmin(hotel.id, {
      is_active: nextActive,
    });
    if (res.error) {
      toast({ title: 'Status toggle failed', description: res.error, variant: 'error' });
      return;
    }
    toast({
      title: nextActive ? 'Property activated' : 'Property deactivated',
      description: `${hotel.name} is now ${nextActive ? 'active' : 'deactivated'}.`,
      variant: 'info',
    });
    await loadHotels();
  };

  const confirmDeleteHotel = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await livePlatformService.deleteHotelAdmin(deleteTarget.id);
    setDeleting(false);
    if (res.error) {
      toast({ title: 'Delete failed', description: res.error, variant: 'error' });
      return;
    }
    toast({
      title: 'Hotel deleted from Supabase',
      description: `${deleteTarget.name} has been permanently removed.`,
      variant: 'info',
    });
    setDeleteTarget(null);
    await loadHotels();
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
    const parsed = parseHotelCsv(text);
    setCsvPreviewRows(parsed);
  };

  const handleRunCsvImport = async () => {
    if (csvPreviewRows.length === 0) return;
    setImportingCsv(true);
    const res = await livePlatformService.importHotelsBatchCsv(csvPreviewRows);
    setImportingCsv(false);
    setCsvReport(res);
    toast({
      title: `CSV Import Complete: ${res.importedCount} queued for review`,
      description: `${res.skippedDuplicates} duplicates skipped · Imported rows remain unpublished until Admin verifies them.`,
      variant: res.errors.length > 0 ? 'warning' : 'success',
    });
    await loadHotels();
  };

  return (
    <div className="space-y-6" data-testid="admin-hotel-management-panel">
      {/* KPI Row from Live PostgreSQL */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassStatCard
          label="Supabase Hotels"
          numericValue={metrics.total}
          sublabel={`${metrics.cities} Indian cities covered`}
          icon={<Building2 className="h-5 w-5" />}
        />
        <GlassStatCard
          label="Published & Live"
          numericValue={metrics.published}
          sublabel="Visible in Customer Discovery"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <GlassStatCard
          label="Pending Review"
          numericValue={metrics.pending}
          sublabel="Awaiting Admin verification"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <GlassStatCard
          label="Draft / Unpublished"
          numericValue={metrics.inactiveOrDraft}
          sublabel="Hidden from public catalog"
          icon={<Store className="h-5 w-5" />}
        />
      </div>

      {/* Main Toolbar */}
      <GlassCard variant="strong" className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Hotel &amp; Restaurant Management (Live Supabase Registry)
            </h2>
            <p className="text-xs text-[var(--role-text-muted)]">
              Create, verify, publish, and manage real Indian hotels, restaurants, Storage galleries,
              coordinates, and linked dining rooms with instant Realtime customer sync.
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
            <CrystalPrimaryButton
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={openCreateModal}
              data-testid="admin-add-hotel-btn"
            >
              Add New Hotel
            </CrystalPrimaryButton>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6F4E37]/60" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, city, PIN, cuisine..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/10 text-xs outline-none focus:border-[#6F4E37]"
            />
          </div>
          <select
            value={pubFilter}
            onChange={(e) => setPubFilter(e.target.value as typeof pubFilter)}
            className="px-3 py-2 rounded-xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/10 text-xs font-semibold outline-none"
          >
            <option value="all">Publication: All</option>
            <option value="published">Published (Live)</option>
            <option value="draft">Draft</option>
            <option value="unpublished">Unpublished</option>
          </select>
          <select
            value={verifyFilter}
            onChange={(e) => setVerifyFilter(e.target.value as typeof verifyFilter)}
            className="px-3 py-2 rounded-xl border border-[#6F4E37]/20 bg-white/75 dark:bg-white/10 text-xs font-semibold outline-none"
          >
            <option value="all">Verification: All</option>
            <option value="verified">Verified</option>
            <option value="pending">Pending Verification</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {/* Listings Table / Genuine Empty State */}
        {loading ? (
          <div className="py-10 text-center text-xs text-[var(--role-text-muted)]">
            Loading verified hotel directory from Supabase...
          </div>
        ) : filteredHotels.length === 0 ? (
          <div
            className="p-8 rounded-2xl border border-dashed border-[#6F4E37]/25 bg-[#E6E0F0]/20 text-center space-y-3"
            data-testid="admin-hotels-empty-state"
          >
            <Building2 className="h-8 w-8 mx-auto text-[#6F4E37]/60" />
            <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
              {hotels.length === 0
                ? 'No hotels registered in Supabase yet.'
                : 'No properties match your active search or status filters.'}
            </p>
            <p className="text-xs text-[var(--role-text-muted)] max-w-md mx-auto">
              Add verified Indian hotels and restaurants using the form or import authorized CSV
              directories. Published properties appear immediately on RESTORA customer discovery.
            </p>
            {hotels.length === 0 && (
              <CrystalPrimaryButton size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={openCreateModal}>
                Create First Hotel Listing
              </CrystalPrimaryButton>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#6F4E37]/15 dark:border-white/15 text-[11px] uppercase tracking-wider text-[var(--role-text-muted)]">
                  <th className="py-3 pr-4 font-bold">Property</th>
                  <th className="py-3 px-3 font-bold">Indian Location</th>
                  <th className="py-3 px-3 font-bold">Cuisine &amp; Capacity</th>
                  <th className="py-3 px-3 font-bold">Status</th>
                  <th className="py-3 pl-3 text-right font-bold">Management Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/10">
                {filteredHotels.map((hotel) => {
                  const isPublished =
                    hotel.status === 'approved' &&
                    (hotel.publication_status ?? 'published') === 'published' &&
                    hotel.is_active !== false;
                  const pubLabel = hotel.publication_status ?? (hotel.status === 'approved' ? 'published' : 'draft');
                  const verLabel = hotel.verification_status ?? (hotel.is_verified ? 'verified' : 'pending');

                  return (
                    <tr
                      key={hotel.id}
                      className="hover:bg-[#E6E0F0]/25 dark:hover:bg-white/5 transition-colors align-top"
                    >
                      <td className="py-3.5 pr-4">
                        <div className="flex items-start gap-3">
                          {hotel.cover_image_url ? (
                            <img
                              src={hotel.cover_image_url}
                              alt={hotel.name}
                              className="w-12 h-12 rounded-xl object-cover shrink-0 border border-white/50"
                            />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-[#6F4E37]/10 flex items-center justify-center shrink-0">
                              <Building2 className="h-5 w-5 text-[#6F4E37]" />
                            </div>
                          )}
                          <div>
                            <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                              {hotel.name}
                            </p>
                            <p className="text-[11px] text-[var(--role-text-muted)]">
                              {hotel.brand_name ? `${hotel.brand_name} · ` : ''}
                              {hotel.property_category || 'Hospitality'} · {hotel.price_range || '₹₹₹'}
                            </p>
                            <p className="text-[10px] font-mono text-[#6F4E37]/75 mt-0.5">
                              /{hotel.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-semibold">
                          {hotel.city}, {hotel.state}
                        </p>
                        <p className="text-[11px] text-[var(--role-text-muted)]">
                          {hotel.area ? `${hotel.area} · ` : ''}
                          {hotel.pin_code ? `PIN ${hotel.pin_code}` : 'No PIN'}
                        </p>
                        {hotel.latitude !== null && hotel.longitude !== null && (
                          <p className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300">
                            {hotel.latitude.toFixed(4)}, {hotel.longitude.toFixed(4)}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-medium max-w-[180px] truncate">
                          {(hotel.cuisine_types ?? []).length > 0
                            ? (hotel.cuisine_types ?? []).join(', ')
                            : 'Not set'}
                        </p>
                        <p className="text-[11px] text-[var(--role-text-muted)]">
                          Seats: {hotel.table_capacity ?? 0} · Source: {hotel.data_source}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 space-y-1">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase ${
                            isPublished
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {pubLabel}
                        </span>
                        <span
                          className={`ml-1 inline-block px-2 py-0.5 rounded-lg text-[10px] font-bold uppercase ${
                            verLabel === 'verified'
                              ? 'bg-[#E6E0F0] text-[#4A3323]'
                              : 'bg-neutral-200 text-neutral-700'
                          }`}
                        >
                          {verLabel}
                        </span>
                        {hotel.is_active === false && (
                          <span className="block text-[10px] font-bold text-rose-600">
                            Deactivated
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewHotel(hotel)}
                            className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-white/10 border border-[#6F4E37]/20 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#E6E0F0]/50"
                          >
                            <Eye className="h-3 w-3" /> Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(hotel)}
                            className="px-2.5 py-1 rounded-lg bg-white/80 dark:bg-white/10 border border-[#6F4E37]/20 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-[#E6E0F0]/50"
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleTogglePublish(hotel)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                              isPublished
                                ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                                : 'crystal-mocha-surface text-white'
                            }`}
                          >
                            {isPublished ? 'Unpublish' : 'Publish Live'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(hotel)}
                            className="px-2.5 py-1 rounded-lg bg-white/70 dark:bg-white/10 border border-[#6F4E37]/20 text-[11px] font-semibold"
                          >
                            {hotel.is_active === false ? 'Activate' : 'Deactivate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(hotel)}
                            className="px-2 py-1 rounded-lg bg-rose-100 text-rose-800 text-[11px] font-semibold inline-flex items-center gap-1 hover:bg-rose-200"
                            title="Delete hotel"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                        <div className="flex flex-wrap justify-end gap-2 mt-1.5 text-[10px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0]">
                          <Link to="/owner/menus" className="hover:underline inline-flex items-center gap-0.5">
                            <Utensils className="h-2.5 w-2.5" /> Menu
                          </Link>
                          <Link to="/owner/tables" className="hover:underline inline-flex items-center gap-0.5">
                            <Store className="h-2.5 w-2.5" /> Tables
                          </Link>
                          <Link to="/owner/reservations" className="hover:underline inline-flex items-center gap-0.5">
                            <CalendarCheck className="h-2.5 w-2.5" /> Bookings
                          </Link>
                          <Link to="/admin/analytics" className="hover:underline inline-flex items-center gap-0.5">
                            <Globe className="h-2.5 w-2.5" /> Analytics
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

      {/* ADD / EDIT HOTEL MODAL */}
      <GlassModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={form.id ? `Edit Property: ${form.name}` : 'Add New Verified Hotel / Restaurant'}
        subtitle="Persists directly to Supabase PostgreSQL & Storage (hotel-images) with instant Realtime customer sync."
        maxWidthClass="max-w-4xl"
      >
        <form onSubmit={handleSaveHotel} className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 text-xs font-semibold flex items-center gap-2">
              <XCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Section 1: Basic Information */}
          <div className="space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37]">
              1. Basic Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Hotel / Restaurant Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g., Taj Connemara / Dakshin"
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
                <label className="font-semibold block mb-1">Slug (auto if blank)</label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="auto-generated-slug"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Hotel Category</label>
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
              <div>
                <label className="font-semibold block mb-1">Restaurant Type</label>
                <select
                  value={form.restaurant_type}
                  onChange={(e) => setForm((p) => ({ ...p, restaurant_type: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                >
                  {RESTAURANT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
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
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="font-semibold block mb-1">Cuisine Types (comma separated)</label>
                <input
                  value={form.cuisine_types_text}
                  onChange={(e) => setForm((p) => ({ ...p, cuisine_types_text: e.target.value }))}
                  placeholder="Chettinad, South Indian, Seafood, Continental"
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
                <label className="font-semibold block mb-1">Contact Phone (+91)</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 98765 43210"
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
              <div>
                <label className="font-semibold block mb-1">Instagram URL</label>
                <input
                  value={form.instagram}
                  onChange={(e) => setForm((p) => ({ ...p, instagram: e.target.value }))}
                  placeholder="https://instagram.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Facebook URL</label>
                <input
                  value={form.facebook}
                  onChange={(e) => setForm((p) => ({ ...p, facebook: e.target.value }))}
                  placeholder="https://facebook.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="font-semibold block mb-1">Editorial Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Highlight culinary heritage, ambiance, signature rooms, and verified hospitality standards..."
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Location Information */}
          <div className="space-y-3 pt-2 border-t border-[#6F4E37]/15">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37]">
              2. Indian Location &amp; Google Maps Coordinates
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
                <label className="font-semibold block mb-1">District</label>
                <input
                  value={form.district}
                  onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))}
                  placeholder="e.g., Chennai"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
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
                <label className="font-semibold block mb-1">Area / Locality</label>
                <input
                  value={form.area}
                  onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
                  placeholder="e.g., Mylapore / Adyar"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">6-Digit PIN Code</label>
                <input
                  value={form.pin_code}
                  onChange={(e) => setForm((p) => ({ ...p, pin_code: e.target.value }))}
                  maxLength={6}
                  placeholder="600004"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="font-semibold block mb-1">Complete Street Address</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                  placeholder="Building, Street, Landmark"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Latitude</label>
                <input
                  value={form.latitude}
                  onChange={(e) => setForm((p) => ({ ...p, latitude: e.target.value }))}
                  placeholder="13.0827"
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">Longitude</label>
                <input
                  value={form.longitude}
                  onChange={(e) => setForm((p) => ({ ...p, longitude: e.target.value }))}
                  placeholder="80.2707"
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
            </div>
          </div>

          {/* Section 3: Visual Information */}
          <div className="space-y-3 pt-2 border-t border-[#6F4E37]/15">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37]">
              3. Visual Media (Supabase Storage `hotel-images`)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Hotel Cover Image URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    value={form.cover_image_url}
                    onChange={(e) => setForm((p) => ({ ...p, cover_image_url: e.target.value }))}
                    placeholder="https://..."
                    className="flex-1 px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                  />
                  <label className="px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-[#E6E0F0]/50 cursor-pointer font-semibold inline-flex items-center gap-1">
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
                <label className="font-semibold block mb-1">Hotel Logo URL / Upload</label>
                <div className="flex gap-2">
                  <input
                    value={form.logo_url}
                    onChange={(e) => setForm((p) => ({ ...p, logo_url: e.target.value }))}
                    placeholder="https://..."
                    className="flex-1 px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                  />
                  <label className="px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-[#E6E0F0]/50 cursor-pointer font-semibold inline-flex items-center gap-1">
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
                          <img src={url} alt={cat.label} className="w-10 h-10 rounded-lg object-cover border" />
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
                            className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-bold opacity-85 hover:opacity-100"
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

          {/* Section 4: Operations & Verification */}
          <div className="space-y-3 pt-2 border-t border-[#6F4E37]/15">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37]">
              4. Operational Settings &amp; Verification Status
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
                <label className="font-semibold block mb-1">Table Capacity (Seats)</label>
                <input
                  type="number"
                  min={0}
                  value={form.table_capacity}
                  onChange={(e) => setForm((p) => ({ ...p, table_capacity: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                />
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <span className="font-semibold block">Weekly Operating Days</span>
              <div className="flex flex-wrap gap-1.5">
                {WEEKLY_DAYS.map((day) => {
                  const active = form.operating_days.includes(day);
                  return (
                    <button
                      type="button"
                      key={day}
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          operating_days: active
                            ? p.operating_days.filter((d) => d !== day)
                            : [...p.operating_days, day],
                        }))
                      }
                      className={`px-2.5 py-1 rounded-lg font-semibold ${
                        active ? 'crystal-mocha-surface text-white' : 'bg-white/60 border border-[#6F4E37]/20'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <span className="font-semibold block">Dining Services</span>
              <div className="flex flex-wrap gap-1.5">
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
                      className={`px-2.5 py-1 rounded-lg font-semibold ${
                        active ? 'bg-[#6F4E37] text-white' : 'bg-white/60 border border-[#6F4E37]/20'
                      }`}
                    >
                      {srv}
                    </button>
                  );
                })}
              </div>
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
                <label className="font-semibold block mb-1">Verification Status</label>
                <select
                  value={form.verification_status}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      verification_status: e.target.value as HotelFormState['verification_status'],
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
                      publication_status: e.target.value as HotelFormState['publication_status'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 dark:bg-white/10"
                >
                  <option value="published">Published (Live Discovery)</option>
                  <option value="draft">Draft</option>
                  <option value="unpublished">Unpublished</option>
                </select>
              </div>
              <div className="flex flex-col justify-center gap-2 pt-2">
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.accepting_reservations}
                    onChange={(e) => setForm((p) => ({ ...p, accepting_reservations: e.target.checked }))}
                  />
                  Accepting Table Reservations
                </label>
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm((p) => ({ ...p, is_active: e.target.checked }))}
                  />
                  Listing Active
                </label>
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.syncLinkedRestaurant}
                    onChange={(e) => setForm((p) => ({ ...p, syncLinkedRestaurant: e.target.checked }))}
                  />
                  Sync Linked Restaurant Record
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#6F4E37]/15">
            <CrystalSecondaryButton type="button" size="sm" onClick={() => setEditorOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit" size="sm" disabled={saving}>
              {saving ? 'Saving to Supabase...' : form.id ? 'Update Property' : 'Save Property'}
            </CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>

      {/* PREVIEW HOTEL MODAL */}
      <GlassModal
        open={Boolean(previewHotel)}
        onClose={() => setPreviewHotel(null)}
        title={previewHotel?.name ?? 'Property Preview'}
        subtitle={
          previewHotel
            ? `${previewHotel.city}, ${previewHotel.state} · ${previewHotel.property_category || 'Hospitality'}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {previewHotel && (
          <div className="space-y-4 text-xs">
            {previewHotel.cover_image_url && (
              <img
                src={previewHotel.cover_image_url}
                alt={previewHotel.name}
                className="w-full h-52 rounded-2xl object-cover border border-white/40"
              />
            )}
            <p className="text-[var(--role-text-muted)] leading-relaxed">
              {previewHotel.description || 'No description provided yet.'}
            </p>
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-white/60 dark:bg-white/5 border border-[#6F4E37]/15">
              <div>
                <p className="font-bold flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#6F4E37]" /> Address
                </p>
                <p className="text-[var(--role-text-muted)] mt-0.5">
                  {previewHotel.address || '—'} {previewHotel.pin_code ? `(${previewHotel.pin_code})` : ''}
                </p>
              </div>
              <div>
                <p className="font-bold">Contact &amp; Verification</p>
                <p className="text-[var(--role-text-muted)] mt-0.5">
                  {previewHotel.phone || '—'} · {previewHotel.email || '—'}
                </p>
                <p className="text-[11px] font-semibold text-[#6F4E37] mt-0.5">
                  Status: {previewHotel.publication_status ?? previewHotel.status} · Verification:{' '}
                  {previewHotel.verification_status ?? 'pending'}
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Link to={`/hotels/${previewHotel.slug}`}>
                <CrystalPrimaryButton size="sm">Open Customer Page</CrystalPrimaryButton>
              </Link>
              <Link to={`/direction?selected=${encodeURIComponent(previewHotel.name)}`}>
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
        title="Confirm Permanent Property Deletion"
        subtitle="Destructive action: deletes this hotel row from Supabase."
        maxWidthClass="max-w-md"
      >
        {deleteTarget && (
          <div className="space-y-4 text-xs">
            <p>
              Are you sure you want to permanently remove <strong>{deleteTarget.name}</strong> (
              {deleteTarget.city}, {deleteTarget.state})? Existing historical bookings remain
              protected unless manually archived.
            </p>
            <div className="flex justify-end gap-2">
              <CrystalSecondaryButton size="sm" onClick={() => setDeleteTarget(null)}>
                Cancel
              </CrystalSecondaryButton>
              <CrystalPrimaryButton
                size="sm"
                onClick={() => void confirmDeleteHotel()}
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
        title="Authorized Indian Hotel Directory CSV Import"
        subtitle="Validates 6-digit Indian PIN codes, prevents duplicates by Google Place ID or address, and stages records as unpublished drafts until reviewed."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#E6E0F0]/35 border border-[#6F4E37]/20">
            <div>
              <p className="font-bold">1. Prepare Authorized CSV Directory</p>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                Supports `name`, `city`, `state`, `pin_code`, `address`, `phone`, `latitude`,
                `longitude`, `google_place_id`. Separate cuisines with `|`.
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
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => void handleCsvFileSelect(e)}
              className="block w-full text-xs"
            />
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
                Imported: {csvReport.importedCount} · Duplicates Skipped:{' '}
                {csvReport.skippedDuplicates}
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
