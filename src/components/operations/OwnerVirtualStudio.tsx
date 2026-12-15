import React, { Suspense, useMemo, useState } from 'react';
import {
  Compass,
  ImagePlus,
  Layers,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Sun,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  LiquidGlassSelect,
} from '../crystal';
import { useToast } from '../ui';
import { Architectural2DFloorPlan } from '../virtual-dining/Architectural2DFloorPlan';
import type { VirtualCameraMode } from '../virtual-dining/VirtualRestaurant3DCanvas';
import { DEMO_INDIAN_RESTAURANTS } from '../../data/indianDemoData';
import { isDemoModeEnabled } from '../../config/environment';
import { useLiveCatalog } from '../../hooks/useLiveCatalog';
import { useVirtualDining } from '../../hooks/useVirtualDining';
import {
  computeVenueSeatingStats,
  FURNITURE_CATALOG,
} from '../../services/virtualDining/virtualDiningRules';
import type {
  ChairStyle,
  DiningZoneId,
  FurnitureCategory,
  FurnitureMaterialFinish,
  LightingPreset,
  SeatStatus,
} from '../../services/virtualDining/virtualDiningTypes';

const LazyVirtualRestaurant3DCanvas = React.lazy(
  () => import('../virtual-dining/VirtualRestaurant3DCanvas')
);

export const OwnerVirtualStudio: React.FC = () => {
  const { toast } = useToast();
  const demoAllowed = isDemoModeEnabled();
  const { restaurants } = useLiveCatalog();
  const studioVenues = demoAllowed ? DEMO_INDIAN_RESTAURANTS : restaurants;
  const {
    getLayout,
    canUndo,
    canRedo,
    undoLayout,
    redoLayout,
    addFurnitureItem,
    updateFurnitureItem,
    removeFurnitureItem,
    setSeatStatus,
    setLightingPreset,
    addEnvironmentImage,
    setFloorPlanReference,
    resetVenueLayout,
  } = useVirtualDining();

  const [activeVenueId, setActiveVenueId] = useState(
    studioVenues[0]?.id ?? ''
  );
  const [previewMode, setPreviewMode] = useState<'2d' | '3d'>('2d');
  const [cameraMode, setCameraMode] = useState<VirtualCameraMode>('orbit');
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [addCategory, setAddCategory] = useState<FurnitureCategory>('circular_marble_table');
  const [addZone, setAddZone] = useState<DiningZoneId>('main_dining');

  const layout = getLayout(activeVenueId);
  const stats = useMemo(() => computeVenueSeatingStats(layout), [layout]);

  const activeFurniture = useMemo(
    () =>
      layout.furniture.find((f) => f.id === selectedFurnitureId) ?? layout.furniture[0] ?? null,
    [layout.furniture, selectedFurnitureId]
  );

  const handleAddFurniture = () => {
    const created = addFurnitureItem(activeVenueId, addCategory, addZone);
    setSelectedFurnitureId(created.id);
    toast({
      title: `Added ${created.label}`,
      description: `${created.seats.length} individual seats synced to customer Virtual Dining.`,
      variant: 'success',
    });
  };

  const handleUploadFloorPlan = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFloorPlanReference(activeVenueId, file.name);
    toast({
      title: `Floor plan reference attached (${file.name})`,
      description: 'Stored in frontend studio state for future digital twin calibration.',
      variant: 'success',
    });
  };

  const handleUploadInteriorPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        addEnvironmentImage(activeVenueId, reader.result);
        toast({
          title: 'Interior lighting reference added',
          variant: 'success',
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6" data-testid="owner-virtual-studio">
      {/* Studio Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold tracking-wide text-[#6F4E37] dark:text-[#E6E0F0]">
            RESTORA Digital Twin &amp; Furniture Architect
          </p>
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Owner Virtual Environment Studio
          </h2>
          <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
            Every furniture placement, material finish, lighting preset, and individual seat status syncs immediately with the customer 2D, 3D, and VR experience.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CrystalSecondaryButton
            size="sm"
            disabled={!canUndo(activeVenueId)}
            onClick={() => undoLayout(activeVenueId)}
            leftIcon={<Undo2 className="h-3.5 w-3.5" />}
          >
            Undo
          </CrystalSecondaryButton>
          <CrystalSecondaryButton
            size="sm"
            disabled={!canRedo(activeVenueId)}
            onClick={() => redoLayout(activeVenueId)}
            leftIcon={<Redo2 className="h-3.5 w-3.5" />}
          >
            Redo
          </CrystalSecondaryButton>
          <CrystalSecondaryButton
            size="sm"
            onClick={() => {
              resetVenueLayout(activeVenueId);
              toast({ title: 'Venue layout restored to curated default', variant: 'info' });
            }}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            Reset
          </CrystalSecondaryButton>
          <CrystalPrimaryButton
            size="sm"
            onClick={() =>
              toast({
                title: 'Virtual Environment Layout Saved',
                description: `${layout.furniture.length} arrangements & ${stats.totalSeats} seats published locally.`,
                variant: 'success',
              })
            }
            leftIcon={<Save className="h-3.5 w-3.5" />}
          >
            Publish Layout
          </CrystalPrimaryButton>
        </div>
      </div>

      {/* Venue Selector + Lighting + 2D/3D Studio Toggle */}
      <GlassCard variant="strong" className="p-4 flex flex-wrap items-end justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 min-w-[260px]">
          <LiquidGlassSelect
            label="Active Dining Venue"
            value={activeVenueId}
            onChange={(val) => {
              setActiveVenueId(val);
              setSelectedFurnitureId(null);
            }}
            options={studioVenues.map((r) => ({
              value: r.id,
              label: `${r.name} (${r.city})`,
            }))}
          />
          <LiquidGlassSelect
            label="Architectural Lighting Preset"
            value={layout.lightingPreset}
            onChange={(val) => setLightingPreset(activeVenueId, val as LightingPreset)}
            options={[
              { value: 'golden_twilight', label: 'Golden Twilight (Ocean Sunset)' },
              { value: 'champagne_evening', label: 'Champagne Evening Gala' },
              { value: 'candlelit_royal', label: 'Candlelit Royal Heritage' },
              { value: 'crystal_daylight', label: 'Crystal Daylight Atrium' },
            ]}
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/8">
          <button
            type="button"
            onClick={() => setPreviewMode('2d')}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
              previewMode === '2d'
                ? 'crystal-mocha-surface text-white'
                : 'text-[#4A3323] dark:text-[#E6E0F0]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>2D Studio Editor</span>
          </button>
          <button
            type="button"
            data-testid="studio-preview-3d-btn"
            onClick={() => setPreviewMode('3d')}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
              previewMode === '3d'
                ? 'crystal-mocha-surface text-white'
                : 'text-[#4A3323] dark:text-[#E6E0F0]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>3D Live Preview</span>
          </button>
        </div>
      </GlassCard>

      {/* Main Studio Workspace: Blueprint / 3D Canvas + Right Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-4">
          {previewMode === '2d' ? (
            <Architectural2DFloorPlan
              layout={layout}
              selectedSeatIds={[]}
              hoveredSeatId={null}
              editorMode
              selectedFurnitureId={activeFurniture?.id ?? null}
              onSelectFurniture={setSelectedFurnitureId}
              onMoveFurniture={(fid, x, z) => updateFurnitureItem(activeVenueId, fid, { x, z })}
            />
          ) : (
            <Suspense
              fallback={
                <div className="h-[520px] rounded-3xl bg-[#1A1310] text-white flex items-center justify-center text-sm font-bold">
                  Loading 3D Studio Preview...
                </div>
              }
            >
              <LazyVirtualRestaurant3DCanvas
                layout={layout}
                selectedSeatIds={[]}
                hoveredSeatId={null}
                activePreviewSeatId={null}
                cameraMode={cameraMode}
                onCameraModeChange={setCameraMode}
                onHoverSeat={() => {}}
                onSelectSeat={(seatId) => {
                  const found = layout.furniture.find((f) => f.seats.some((s) => s.id === seatId));
                  if (found) setSelectedFurnitureId(found.id);
                }}
                onLightingPresetChange={(p) => setLightingPreset(activeVenueId, p)}
                heightClassName="h-[520px]"
              />
            </Suspense>
          )}

          {/* Floor Plan & Environment Photography Assets */}
          <GlassCard variant="strong" className="p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Digital Twin Reference Assets (Future Real-Scan Calibration)
              </p>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                {layout.floorPlanReferenceName
                  ? `Attached Floor Plan: ${layout.floorPlanReferenceName}`
                  : 'Upload architectural blueprints or interior lighting photos to prepare for full 3D scans.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="px-3.5 py-2 rounded-xl bg-white/85 dark:bg-white/10 border border-[#6F4E37]/20 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-white">
                <Upload className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                <span>Upload Floor Plan</span>
                <input
                  type="file"
                  accept="image/*,.pdf,.svg"
                  onChange={handleUploadFloorPlan}
                  className="hidden"
                />
              </label>
              <label className="px-3.5 py-2 rounded-xl bg-white/85 dark:bg-white/10 border border-[#6F4E37]/20 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-white">
                <ImagePlus className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                <span>Add Interior Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadInteriorPhoto}
                  className="hidden"
                />
              </label>
            </div>
          </GlassCard>
        </div>

        {/* Right Column: Add Luxury Furniture + Selected Arrangement Inspector */}
        <div className="xl:col-span-4 space-y-4">
          {/* Add Furniture Card */}
          <GlassCard variant="strong" className="p-5 space-y-3.5">
            <p className="text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
              Luxury Furniture Library
            </p>
            <LiquidGlassSelect
              label="Furniture Model"
              value={addCategory}
              onChange={(v) => setAddCategory(v as FurnitureCategory)}
              options={FURNITURE_CATALOG.map((spec) => ({
                value: spec.category,
                label: `${spec.name} (${spec.defaultSeats} seats)`,
              }))}
            />
            <LiquidGlassSelect
              label="Dining Zone"
              value={addZone}
              onChange={(v) => setAddZone(v as DiningZoneId)}
              options={layout.zones.map((z) => ({ value: z.id, label: z.name }))}
            />
            <CrystalPrimaryButton
              size="sm"
              className="w-full"
              data-testid="studio-add-furniture-btn"
              onClick={handleAddFurniture}
              leftIcon={<Plus className="h-4 w-4" />}
            >
              Place Furniture in Dining Room
            </CrystalPrimaryButton>
          </GlassCard>

          {/* Selected Furniture Inspector */}
          {activeFurniture && (
            <GlassCard variant="strong" className="p-5 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0]">
                    Editing {activeFurniture.code}
                  </p>
                  <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    {activeFurniture.label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    removeFurnitureItem(activeVenueId, activeFurniture.id);
                    setSelectedFurnitureId(null);
                    toast({ title: `Removed ${activeFurniture.code}`, variant: 'info' });
                  }}
                  className="p-2 rounded-xl text-rose-700 hover:bg-rose-500/12 cursor-pointer"
                  title="Delete furniture arrangement"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <GlassInput
                label="Display Label"
                value={activeFurniture.label}
                onChange={(e) =>
                  updateFurnitureItem(activeVenueId, activeFurniture.id, {
                    label: e.target.value,
                  })
                }
              />

              <div className="grid grid-cols-2 gap-3">
                <LiquidGlassSelect
                  label="Material Finish"
                  value={activeFurniture.materialFinish}
                  onChange={(v) =>
                    updateFurnitureItem(activeVenueId, activeFurniture.id, {
                      materialFinish: v as FurnitureMaterialFinish,
                    })
                  }
                  options={[
                    { value: 'carrara_marble', label: 'Carrara Marble' },
                    { value: 'espresso_walnut', label: 'Espresso Walnut' },
                    { value: 'ivory_travertine', label: 'Ivory Travertine' },
                    { value: 'mocha_velvet', label: 'Mocha Velvet' },
                    { value: 'lavender_velvet', label: 'Pale Lavender Velvet' },
                    { value: 'champagne_bronze', label: 'Champagne Bronze' },
                  ]}
                />
                <LiquidGlassSelect
                  label="Chair Style"
                  value={activeFurniture.chairStyle}
                  onChange={(v) =>
                    updateFurnitureItem(activeVenueId, activeFurniture.id, {
                      chairStyle: v as ChairStyle,
                    })
                  }
                  options={[
                    { value: 'velvet_chair', label: 'Velvet Chair' },
                    { value: 'leather_chair', label: 'Leather Chair' },
                    { value: 'designer_armchair', label: 'Designer Armchair' },
                    { value: 'upholstered_chair', label: 'Upholstered Chair' },
                    { value: 'sofa_cushion', label: 'Sofa Cushion' },
                    { value: 'terrace_chair', label: 'Terrace Chair' },
                  ]}
                />
              </div>

              {/* Rotation, Scale, Seat Count */}
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold">Rotation</span>
                  <span className="font-mono tabular-nums">{activeFurniture.rotationDeg}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={345}
                  step={15}
                  value={activeFurniture.rotationDeg}
                  onChange={(e) =>
                    updateFurnitureItem(activeVenueId, activeFurniture.id, {
                      rotationDeg: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#6F4E37]"
                />

                <div className="flex items-center justify-between pt-1">
                  <span className="font-bold">Scale</span>
                  <span className="font-mono tabular-nums">{activeFurniture.scale.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.35}
                  step={0.05}
                  value={activeFurniture.scale}
                  onChange={(e) =>
                    updateFurnitureItem(activeVenueId, activeFurniture.id, {
                      scale: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#6F4E37]"
                />

                <div className="flex items-center justify-between pt-1">
                  <span className="font-bold">Individual Seats</span>
                  <span className="font-mono tabular-nums">{activeFurniture.seats.length}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  step={1}
                  value={activeFurniture.seats.length}
                  onChange={(e) =>
                    updateFurnitureItem(activeVenueId, activeFurniture.id, {
                      seatCount: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[#6F4E37]"
                />
              </div>

              {/* Individual Seat Status Manager */}
              <div className="pt-2 border-t border-[#6F4E37]/12 dark:border-white/10 space-y-2">
                <p className="text-[11px] font-extrabold text-[#4A3323] dark:text-[#E6E0F0]">
                  Individual Seat Availability
                </p>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {activeFurniture.seats.map((seat) => (
                    <div
                      key={seat.id}
                      className="flex items-center justify-between gap-2 text-xs py-1"
                    >
                      <span className="font-mono font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        {seat.seatCode}
                      </span>
                      <select
                        value={seat.status}
                        onChange={(e) =>
                          setSeatStatus(
                            activeVenueId,
                            activeFurniture.id,
                            seat.id,
                            e.target.value as SeatStatus
                          )
                        }
                        className="rounded-lg bg-white/85 dark:bg-white/10 border border-[#6F4E37]/18 px-2 py-1 text-[11px] font-bold"
                      >
                        <option value="available">Available</option>
                        <option value="reserved">Reserved</option>
                        <option value="occupied">Occupied</option>
                        <option value="unavailable">Unavailable</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>
          )}
        </div>
      </div>
    </div>
  );
};
