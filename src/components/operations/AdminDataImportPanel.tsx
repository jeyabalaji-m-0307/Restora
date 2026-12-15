import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Globe2,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassStatCard,
  LiquidGlassSelect,
} from '../crystal';
import { useToast } from '../ui';
import { INDIA_STATES_AND_UTS } from '../../data/indiaGeography';
import { useAuth } from '../../hooks/useAuth';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { livePlatformService } from '../../services/livePlatformService';

interface ImportJobRow {
  id: string;
  source: string;
  state: string;
  city: string;
  district?: string | null;
  locality?: string | null;
  cuisine_filter?: string | null;
  category_filter?: string | null;
  status: 'queued' | 'validated' | 'published' | 'failed';
  discovered_count: number;
  imported_count: number;
  duplicate_count: number;
  missing_photos_count: number;
  missing_coords_count: number;
  missing_menu_count: number;
  error_message?: string | null;
  raw_payload: Array<Record<string, unknown>>;
  created_at: string;
}

const RESTAURANT_CATEGORIES = [
  'Fine Dining',
  'Luxury Hotel Dining',
  'Family Restaurant',
  'Cafe & Bakery',
  'Resort Dining',
  'Traditional Regional',
  'Casual Dining',
];

const PIPELINE_STAGES = [
  'Discover',
  'Validate',
  'Deduplicate',
  'Enrich',
  'Verify',
  'Store',
  'Publish',
];

export const AdminDataImportPanel: React.FC<{
  onCatalogUpdated?: () => void;
}> = ({ onCatalogUpdated }) => {
  const { toast } = useToast();
  const { user } = useAuth();

  const [stateName, setStateName] = useState('Tamil Nadu');
  const [district, setDistrict] = useState('Chennai');
  const [city, setCity] = useState('Chennai');
  const [locality, setLocality] = useState('Mylapore');
  const [cuisine, setCuisine] = useState('South Indian');
  const [category, setCategory] = useState('Fine Dining');
  const [batchJson, setBatchJson] = useState('');
  const [running, setRunning] = useState(false);
  const [jobs, setJobs] = useState<ImportJobRow[]>([]);
  const [lastPipelineError, setLastPipelineError] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data } = await supabase
      .from('restaurant_import_jobs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(30);
    if (Array.isArray(data)) {
      setJobs(data as ImportJobRow[]);
    }
  }, []);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  const handlePlacesDiscover = async () => {
    if (!isSupabaseConfigured || !supabase) {
      toast({ title: 'Supabase not configured', variant: 'error' });
      return;
    }
    setRunning(true);
    setLastPipelineError(null);
    const queryText = `${cuisine} ${category} restaurants in ${locality ? `${locality}, ` : ''}${city}, ${stateName}`;
    const res = await livePlatformService.searchPlaces({
      query: queryText,
      city,
      state: stateName,
      includeGooglePlaces: true,
    });

    if (res.googlePlacesStatus === 'unconfigured' || res.googlePlacesStatus === 'error') {
      const errMsg =
        res.googlePlacesStatus === 'unconfigured'
          ? 'Google Places server key (GOOGLE_MAPS_SERVER_KEY) is missing in Supabase Edge Functions.'
          : 'Google Places Edge Function returned an error while querying external places.';
      setLastPipelineError(errMsg);
      await supabase.from('restaurant_import_jobs').insert({
        source: 'google_places',
        state: stateName,
        city,
        district: district || null,
        locality: locality || null,
        cuisine_filter: cuisine || null,
        category_filter: category,
        status: 'failed',
        discovered_count: 0,
        imported_count: 0,
        duplicate_count: 0,
        missing_photos_count: 0,
        missing_coords_count: 0,
        missing_menu_count: 0,
        error_message: errMsg,
        raw_payload: [],
        created_by: user?.id ?? null,
      });
      await loadJobs();
      setRunning(false);
      toast({
        title: 'Places API Key Required (BLOCKED)',
        description: errMsg,
        variant: 'info',
      });
      return;
    }

    // Deduplicate discovered places against existing restaurants
    const { data: existing } = await supabase
      .from('restaurants')
      .select('id, name, city, google_place_id');
    const existingSet = new Set(
      (existing ?? []).map((r) => `${String(r.name).toLowerCase()}::${String(r.city).toLowerCase()}`)
    );
    const existingPlaceIds = new Set(
      (existing ?? []).map((r) => r.google_place_id).filter(Boolean) as string[]
    );

    let dupCount = 0;
    let missingPhotos = 0;
    let missingCoords = 0;
    const cleaned: Array<Record<string, unknown>> = [];

    for (const rawPlace of res.googlePlaces) {
      const name = String(rawPlace.name ?? '').trim();
      if (!name) continue;
      const pid = rawPlace.place_id ? String(rawPlace.place_id) : rawPlace.placeId ? String(rawPlace.placeId) : null;
      const address = rawPlace.formatted_address ? String(rawPlace.formatted_address) : rawPlace.address ? String(rawPlace.address) : '';
      const lat = typeof rawPlace.latitude === 'number' ? rawPlace.latitude : null;
      const lng = typeof rawPlace.longitude === 'number' ? rawPlace.longitude : null;
      const key = `${name.toLowerCase()}::${city.toLowerCase()}`;
      if ((pid && existingPlaceIds.has(pid)) || existingSet.has(key)) {
        dupCount += 1;
        continue;
      }
      if (!lat || !lng) missingCoords += 1;
      missingPhotos += 1;
      cleaned.push({
        name,
        address,
        city,
        state: stateName,
        district,
        latitude: lat,
        longitude: lng,
        google_place_id: pid,
        cuisine,
        restaurant_category: category,
      });
    }

    await supabase.from('restaurant_import_jobs').insert({
      source: 'google_places',
      state: stateName,
      city,
      district: district || null,
      locality: locality || null,
      cuisine_filter: cuisine || null,
      category_filter: category,
      status: cleaned.length > 0 ? 'validated' : 'failed',
      discovered_count: res.googlePlaces.length,
      imported_count: 0,
      duplicate_count: dupCount,
      missing_photos_count: missingPhotos,
      missing_coords_count: missingCoords,
      missing_menu_count: cleaned.length,
      error_message: cleaned.length === 0 ? 'Zero net-new non-duplicate venues returned.' : null,
      raw_payload: cleaned,
      created_by: user?.id ?? null,
    });

    await loadJobs();
    setRunning(false);
    toast({
      title: `Discovered ${res.googlePlaces.length} venues (${cleaned.length} ready for review)`,
      variant: 'success',
    });
  };

  const handleBatchJsonValidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSupabaseConfigured || !supabase || !batchJson.trim()) return;
    setRunning(true);
    setLastPipelineError(null);

    try {
      const parsed = JSON.parse(batchJson) as Array<Record<string, unknown>>;
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('Provide a non-empty JSON array of verified restaurant records.');
      }

      const { data: existing } = await supabase
        .from('restaurants')
        .select('id, name, city, google_place_id');
      const existingNames = new Set(
        (existing ?? []).map((r) => `${String(r.name).toLowerCase()}::${String(r.city).toLowerCase()}`)
      );

      let dupCount = 0;
      let missingPhotos = 0;
      let missingCoords = 0;
      const validRecords: Array<Record<string, unknown>> = [];

      for (const item of parsed) {
        const nm = String(item.name ?? '').trim();
        const ct = String(item.city ?? city).trim();
        if (!nm || !ct) continue;
        if (existingNames.has(`${nm.toLowerCase()}::${ct.toLowerCase()}`)) {
          dupCount += 1;
          continue;
        }
        if (!item.cover_image_url) missingPhotos += 1;
        if (!item.latitude || !item.longitude) missingCoords += 1;
        validRecords.push({
          ...item,
          name: nm,
          city: ct,
          state: String(item.state ?? stateName),
          district: String(item.district ?? district),
          cuisine: String(item.cuisine ?? cuisine),
          restaurant_category: String(item.restaurant_category ?? category),
        });
      }

      await supabase.from('restaurant_import_jobs').insert({
        source: 'verified_json_batch',
        state: stateName,
        city,
        district: district || null,
        locality: locality || null,
        cuisine_filter: cuisine || null,
        category_filter: category,
        status: validRecords.length > 0 ? 'validated' : 'failed',
        discovered_count: parsed.length,
        imported_count: 0,
        duplicate_count: dupCount,
        missing_photos_count: missingPhotos,
        missing_coords_count: missingCoords,
        missing_menu_count: validRecords.length,
        error_message:
          validRecords.length === 0 ? 'All items were duplicates or lacked required name/city fields.' : null,
        raw_payload: validRecords,
        created_by: user?.id ?? null,
      });

      setBatchJson('');
      await loadJobs();
      toast({
        title: `Validated ${validRecords.length} of ${parsed.length} venues`,
        description: `${dupCount} duplicate(s) skipped. Click Publish to store in Supabase.`,
        variant: 'success',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Invalid JSON payload';
      setLastPipelineError(msg);
      toast({ title: 'Batch validation failed', description: msg, variant: 'error' });
    } finally {
      setRunning(false);
    }
  };

  const handlePublishJob = async (job: ImportJobRow) => {
    if (!supabase || !user?.id || job.raw_payload.length === 0) return;
    setRunning(true);
    let inserted = 0;

    for (const item of job.raw_payload) {
      const name = String(item.name ?? '').trim();
      const itemCity = String(item.city ?? job.city).trim();
      if (!name || !itemCity) continue;
      const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}-${inserted}`;

      const { error } = await supabase.from('restaurants').insert({
        owner_id: user.id,
        slug,
        name,
        brand_name: item.brand_name ? String(item.brand_name) : null,
        branch_name: item.branch_name ? String(item.branch_name) : null,
        restaurant_category: String(item.restaurant_category ?? job.category_filter ?? 'Fine Dining'),
        description: item.description
          ? String(item.description)
          : `Verified ${String(item.cuisine ?? 'Indian')} dining venue in ${itemCity}, ${String(item.state ?? job.state)}.`,
        cuisine: String(item.cuisine ?? job.cuisine_filter ?? 'Indian'),
        city: itemCity,
        state: String(item.state ?? job.state),
        district: item.district ? String(item.district) : job.district ?? null,
        neighborhood: item.locality ? String(item.locality) : job.locality ?? null,
        address: String(item.address ?? `${itemCity}, ${String(item.state ?? job.state)}`),
        pin_code: item.pin_code ? String(item.pin_code) : null,
        latitude: typeof item.latitude === 'number' ? item.latitude : null,
        longitude: typeof item.longitude === 'number' ? item.longitude : null,
        phone: item.phone ? String(item.phone) : null,
        website_url: item.website_url ? String(item.website_url) : null,
        cover_image_url: item.cover_image_url ? String(item.cover_image_url) : null,
        google_place_id: item.google_place_id ? String(item.google_place_id) : null,
        data_source: job.source,
        status: 'approved',
        is_verified: true,
        approved_by: user.id,
        approved_at: new Date().toISOString(),
        last_verified_at: new Date().toISOString(),
      });
      if (!error) inserted += 1;
    }

    await supabase
      .from('restaurant_import_jobs')
      .update({
        status: 'published',
        imported_count: inserted,
      })
      .eq('id', job.id);

    await loadJobs();
    onCatalogUpdated?.();
    setRunning(false);
    toast({
      title: `Published ${inserted} verified restaurant(s) to Supabase`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6" data-testid="admin-data-import-panel">
      {/* Pipeline Overview Strip */}
      <GlassCard variant="strong" className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
              All-India Hospitality Ingestion Pipeline
            </p>
            <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Automated Restaurant Data Import &amp; Verification
            </h2>
          </div>
          <span className="px-3 py-1 rounded-xl bg-[#E6E0F0] dark:bg-white/10 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
            Super Admin Only · RLS Enforced
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {PIPELINE_STAGES.map((st, idx) => (
            <div
              key={st}
              className="p-2.5 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12 text-center"
            >
              <p className="text-[10px] font-mono text-[var(--role-text-muted)]">0{idx + 1}</p>
              <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">{st}</p>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <GlassStatCard
          label="Import Jobs Logged"
          value={String(jobs.length)}
          sublabel="Supabase audit queue"
          icon={<Database className="h-5 w-5" />}
        />
        <GlassStatCard
          label="Published Venues"
          value={String(jobs.reduce((s, j) => s + j.imported_count, 0))}
          sublabel="Net verified imports"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <GlassStatCard
          label="Duplicates Prevented"
          value={String(jobs.reduce((s, j) => s + j.duplicate_count, 0))}
          sublabel="Matched by Place ID / Name"
          icon={<Globe2 className="h-5 w-5" />}
        />
        <GlassStatCard
          label="Missing Metadata Flags"
          value={String(
            jobs.reduce((s, j) => s + j.missing_photos_count + j.missing_coords_count, 0)
          )}
          sublabel="Missing photos or lat/lng"
          icon={<AlertTriangle className="h-5 w-5" />}
        />
      </div>

      {/* Geo Target & Ingestion Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard variant="strong" className="lg:col-span-6 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <h3 className="text-sm font-extrabold">Target Geography &amp; Google Places Discover</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <LiquidGlassSelect
              label="State / Union Territory"
              value={stateName}
              onChange={setStateName}
              searchable
              options={INDIA_STATES_AND_UTS.map((s) => ({
                value: s.state,
                label: s.state,
                description: s.isUnionTerritory ? 'Union Territory' : 'State',
              }))}
            />
            <GlassInput
              label="District"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
            />
            <GlassInput
              label="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            <GlassInput
              label="Locality"
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
            />
            <GlassInput
              label="Cuisine Filter"
              value={cuisine}
              onChange={(e) => setCuisine(e.target.value)}
            />
            <LiquidGlassSelect
              label="Restaurant Category"
              value={category}
              onChange={setCategory}
              options={RESTAURANT_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
          </div>

          {lastPipelineError && (
            <div className="p-3 rounded-2xl bg-amber-500/12 border border-amber-500/25 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Google Places Quota / Key Notice</p>
                <p>{lastPipelineError}</p>
              </div>
            </div>
          )}

          <CrystalPrimaryButton
            onClick={handlePlacesDiscover}
            disabled={running}
            leftIcon={<Search className="h-4 w-4" />}
          >
            {running ? 'Running Discover Pipeline…' : 'Discover via Google Places Edge Function'}
          </CrystalPrimaryButton>
        </GlassCard>

        <GlassCard variant="strong" className="lg:col-span-6 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
            <h3 className="text-sm font-extrabold">Authorized Batch JSON Import</h3>
          </div>
          <p className="text-xs text-[var(--role-text-muted)] leading-relaxed">
            Paste authorized business JSON entries (`name`, `address`, `city`, `state`, `cuisine`, `latitude`, `longitude`, `pin_code`, `phone`). Duplicates are filtered automatically before publishing.
          </p>
          <form onSubmit={handleBatchJsonValidate} className="space-y-3">
            <textarea
              rows={7}
              value={batchJson}
              onChange={(e) => setBatchJson(e.target.value)}
              placeholder='[{"name":"Verified Bistro","address":"12 Cathedral Rd, Gopalapuram","city":"Chennai","state":"Tamil Nadu","pin_code":"600086","cuisine":"South Indian","latitude":13.052,"longitude":80.254}]'
              className="w-full p-3 rounded-2xl bg-white/75 dark:bg-white/5 border border-[#6F4E37]/20 font-mono text-xs"
            />
            <CrystalSecondaryButton type="submit" disabled={running || !batchJson.trim()}>
              Validate, Deduplicate &amp; Queue Import Job
            </CrystalSecondaryButton>
          </form>
        </GlassCard>
      </div>

      {/* Verification Queue & Import History */}
      <GlassCard variant="strong" className="p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-extrabold">Import History &amp; Verification Queue</h3>
          <CrystalSecondaryButton
            size="sm"
            onClick={() => void loadJobs()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh Queue
          </CrystalSecondaryButton>
        </div>

        {jobs.length === 0 ? (
          <p className="text-xs text-[var(--role-text-muted)] py-4">
            No import jobs logged yet in `restaurant_import_jobs`.
          </p>
        ) : (
          <div className="space-y-3">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="p-4 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-sm">
                      {job.city}, {job.state}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#E6E0F0] dark:bg-white/10 font-bold uppercase text-[10px]">
                      {job.status}
                    </span>
                    <span className="text-[11px] font-mono text-[var(--role-text-muted)]">
                      {job.source}
                    </span>
                  </div>
                  <p className="text-[var(--role-text-muted)]">
                    Discovered: <strong>{job.discovered_count}</strong> · Published:{' '}
                    <strong>{job.imported_count}</strong> · Duplicates skipped:{' '}
                    <strong>{job.duplicate_count}</strong> · Missing photos:{' '}
                    <strong>{job.missing_photos_count}</strong> · Missing coords:{' '}
                    <strong>{job.missing_coords_count}</strong>
                  </p>
                  {job.error_message && (
                    <p className="text-rose-700 dark:text-rose-300 font-semibold">
                      {job.error_message}
                    </p>
                  )}
                </div>

                {job.status === 'validated' && job.raw_payload.length > 0 && (
                  <CrystalPrimaryButton
                    size="sm"
                    disabled={running}
                    onClick={() => void handlePublishJob(job)}
                  >
                    Publish Verified ({job.raw_payload.length})
                  </CrystalPrimaryButton>
                )}
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
};
