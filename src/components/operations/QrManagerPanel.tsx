import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Ban,
  Building2,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassModal,
  LiquidGlassSelect,
} from '../crystal';
import { RestoraLogo } from '../brand/RestoraLogo';
import { useToast } from '../ui';
import { buildQrMenuUrl } from '../../config/portals';
import { DEMO_INDIAN_RESTAURANTS } from '../../data/indianDemoData';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useQrRegistry } from '../../hooks/useQrRegistry';
import {
  formatRestoraTableIdentifier,
  getBranchesForRestaurant,
  type QrRecordStatus,
  type TableQrRecord,
} from '../../services/qr/qrRegistryService';

interface QrManagerPanelProps {
  mode: 'owner' | 'admin';
  defaultRestaurantId?: string;
}

const STATUS_BADGE: Record<QrRecordStatus, { label: string; className: string }> = {
  active: {
    label: 'Active',
    className:
      'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30',
  },
  deactivated: {
    label: 'Deactivated',
    className: 'bg-red-500/15 text-red-800 dark:text-red-300 border border-red-500/30',
  },
  expired: {
    label: 'Expired Session',
    className: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30',
  },
};

export const QrManagerPanel: React.FC<QrManagerPanelProps> = ({
  mode,
  defaultRestaurantId = 'demo-rest-surya-mahal',
}) => {
  const { toast } = useToast();
  const { tables } = useOrderTracking();
  const { records, regenerateToken, setQrStatus, bulkGenerateForRestaurant } = useQrRegistry();

  const availableRestaurants = useMemo(() => {
    if (mode === 'admin') return DEMO_INDIAN_RESTAURANTS;
    // Owner can manage their flagship venue and any linked venues in demo mode
    return DEMO_INDIAN_RESTAURANTS.filter((r) => r.status === 'approved');
  }, [mode]);

  const [selectedRestaurantId, setSelectedRestaurantId] = useState(
    () =>
      availableRestaurants.find((r) => r.id === defaultRestaurantId)?.id ??
      availableRestaurants[0]?.id ??
      'demo-rest-surya-mahal'
  );

  const selectedRestaurant = useMemo(
    () =>
      availableRestaurants.find((r) => r.id === selectedRestaurantId) ?? availableRestaurants[0],
    [availableRestaurants, selectedRestaurantId]
  );

  const branches = useMemo(
    () => getBranchesForRestaurant(selectedRestaurant),
    [selectedRestaurant]
  );
  const [selectedBranchId, setSelectedBranchId] = useState(branches[0]?.id ?? '');
  const activeBranch = useMemo(
    () => branches.find((b) => b.id === selectedBranchId) ?? branches[0],
    [branches, selectedBranchId]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [sectionFilter, setSectionFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | QrRecordStatus>('all');
  const [previewRecord, setPreviewRecord] = useState<TableQrRecord | null>(null);
  const [tableTentOpen, setTableTentOpen] = useState(false);
  const [tableTentRecords, setTableTentRecords] = useState<TableQrRecord[]>([]);

  const qrSvgContainerRef = useRef<HTMLDivElement | null>(null);

  const scopedRecords = useMemo(() => {
    // Match records for selected restaurant & branch; if branch hasn't been generated yet, show main branch records
    const byBranch = records.filter(
      (r) => r.restaurantId === selectedRestaurant.id && r.branchId === activeBranch.id
    );
    const base =
      byBranch.length > 0
        ? byBranch
        : records.filter((r) => r.restaurantId === selectedRestaurant.id);

    const q = searchQuery.trim().toLowerCase();
    return base.filter((rec) => {
      if (sectionFilter !== 'All' && rec.section !== sectionFilter) return false;
      if (statusFilter !== 'all' && rec.status !== statusFilter) return false;
      if (
        q &&
        !`${rec.tableNumber} ${rec.tableName} ${rec.section} ${rec.restaurantName} ${rec.token}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeBranch.id, records, searchQuery, sectionFilter, selectedRestaurant.id, statusFilter]);

  const sections = useMemo(
    () => ['All', ...Array.from(new Set(tables.map((t) => t.section)))],
    [tables]
  );

  const getCanonicalUrl = (rec: TableQrRecord) =>
    buildQrMenuUrl({
      restaurantId: rec.restaurantId,
      tableId: rec.tableId,
      token: rec.token,
    });

  const getRelativePath = (rec: TableQrRecord) =>
    `/menu/${encodeURIComponent(rec.restaurantId)}/${encodeURIComponent(
      rec.tableId
    )}?token=${encodeURIComponent(rec.token)}`;

  const handleBulkGenerate = () => {
    const generated = bulkGenerateForRestaurant(selectedRestaurant, activeBranch.id, tables);
    toast({
      title: `Bulk generated ${generated.length} table QR codes`,
      description: `${selectedRestaurant.name} (${activeBranch.name}) · Unique demo tokens refreshed.`,
      variant: 'success',
    });
  };

  const handleDownloadSingleSvg = (rec: TableQrRecord) => {
    const svgEl = document.querySelector<SVGElement>(`[data-qr-svg-id="${rec.id}"]`);
    if (!svgEl) {
      toast({
        title: 'Open Preview to export QR image',
        description: 'Could not locate rendered SVG element.',
        variant: 'info',
      });
      return;
    }
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgEl);
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `restora-qr-${rec.restaurantId}-${rec.tableNumber.toLowerCase()}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast({
      title: `Downloaded QR for Table ${rec.tableNumber}`,
      variant: 'success',
    });
  };

  const handleDownloadAllBatch = () => {
    const rows = scopedRecords.map((rec) => ({
      identifier: formatRestoraTableIdentifier(rec.restaurantName, rec.tableNumber),
      restaurantId: rec.restaurantId,
      restaurantName: rec.restaurantName,
      branchName: rec.branchName,
      tableId: rec.tableId,
      tableNumber: rec.tableNumber,
      section: rec.section,
      status: rec.status,
      token: rec.token,
      qrUrl: getCanonicalUrl(rec),
    }));

    const htmlLines = scopedRecords
      .map((rec) => {
        const svgEl = document.querySelector<SVGElement>(`[data-qr-svg-id="${rec.id}"]`);
        const svgMarkup = svgEl ? svgEl.outerHTML : '';
        return `
          <div style="border:1px solid #d6d4d0;border-radius:18px;padding:20px;text-align:center;break-inside:avoid;font-family:system-ui,sans-serif;">
            <div style="font-size:11px;font-weight:700;color:#6F4E37;letter-spacing:0.12em;text-transform:uppercase;">RESTORA · Digital Table Menu</div>
            <h2 style="margin:6px 0 2px;font-size:16px;color:#2C1E15;">${rec.restaurantName}</h2>
            <p style="margin:0 0 12px;font-size:12px;color:#5A3E2B;">${rec.branchName} · Table ${rec.tableNumber} (${rec.section})</p>
            <div style="display:inline-block;padding:10px;background:#fff;border-radius:12px;border:1px solid #e5e4e2;">${svgMarkup}</div>
            <p style="margin:10px 0 0;font-size:10px;font-family:monospace;color:#666;word-break:break-all;">${getCanonicalUrl(
              rec
            )}</p>
          </div>
        `;
      })
      .join('\n');

    const fullHtml = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>RESTORA QR Table Tents — ${selectedRestaurant.name}</title>
  </head>
  <body style="margin:24px;background:#f7f6f4;">
    <h1 style="font-family:system-ui,sans-serif;color:#2C1E15;font-size:20px;">RESTORA Table QR Pack — ${selectedRestaurant.name} (${rows.length} tables)</h1>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:18px;margin-top:16px;">
      ${htmlLines}
    </div>
  </body>
</html>`;

    const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `restora-all-table-qrs-${selectedRestaurant.slug}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({
      title: `Downloaded ${rows.length} Table QRs`,
      description: 'Printable HTML pack saved locally.',
      variant: 'success',
    });
  };

  const openPrintTents = (targetRecords: TableQrRecord[]) => {
    setTableTentRecords(targetRecords);
    setTableTentOpen(true);
  };

  return (
    <div className="space-y-6" data-testid="qr-manager-panel">
      {/* Header Controls Card */}
      <GlassCard variant="strong" className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
              <QrCode className="h-3.5 w-3.5" />
              <span>
                {mode === 'admin'
                  ? 'RESTORA Network · Global Table QR Oversight'
                  : 'Owner QR Studio · Unique Per-Table Digital Menus'}
              </span>
            </p>
            <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              Table QR Code Generator &amp; Registry
            </h2>
            <p className="text-xs text-[var(--role-text-muted)] max-w-2xl">
              Every table owns a unique, non-guessable demo token mapped to its exact restaurant,
              branch, and table ID. QR codes never store sensitive customer or payment data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CrystalSecondaryButton
              size="sm"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={handleDownloadAllBatch}
              disabled={scopedRecords.length === 0}
            >
              Download All ({scopedRecords.length})
            </CrystalSecondaryButton>
            <CrystalSecondaryButton
              size="sm"
              leftIcon={<Printer className="h-3.5 w-3.5" />}
              onClick={() => openPrintTents(scopedRecords)}
              disabled={scopedRecords.length === 0}
            >
              Print Table Tents
            </CrystalSecondaryButton>
            <CrystalPrimaryButton
              size="sm"
              leftIcon={<Sparkles className="h-3.5 w-3.5" />}
              onClick={handleBulkGenerate}
            >
              Bulk Generate QRs
            </CrystalPrimaryButton>
          </div>
        </div>

        {/* Property, Branch, Search & Status Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <LiquidGlassSelect
            label="Restaurant / Property"
            value={selectedRestaurant.id}
            onChange={(val) => {
              setSelectedRestaurantId(val);
              const nextRest = availableRestaurants.find((r) => r.id === val) ?? availableRestaurants[0];
              const nextBranches = getBranchesForRestaurant(nextRest);
              setSelectedBranchId(nextBranches[0]?.id ?? '');
            }}
            leftIcon={<Building2 className="h-4 w-4" />}
            options={availableRestaurants.map((r) => ({
              value: r.id,
              label: r.name,
              description: `${r.city} · ${r.cuisine}`,
            }))}
          />

          <LiquidGlassSelect
            label="Branch / Wing"
            value={activeBranch.id}
            onChange={setSelectedBranchId}
            options={branches.map((b) => ({
              value: b.id,
              label: b.name,
              description: b.city,
            }))}
          />

          <GlassInput
            label="Search Tables or Tokens"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Table T-01, Rooftop, token…"
            leftIcon={<Search className="h-4 w-4" />}
          />

          <div className="grid grid-cols-2 gap-2">
            <LiquidGlassSelect
              label="Section"
              value={sectionFilter}
              onChange={setSectionFilter}
              options={sections.map((sec) => ({ value: sec, label: sec }))}
            />
            <LiquidGlassSelect
              label="QR Status"
              value={statusFilter}
              onChange={(val) => setStatusFilter(val as 'all' | QrRecordStatus)}
              options={[
                { value: 'all', label: 'All Status' },
                { value: 'active', label: 'Active' },
                { value: 'deactivated', label: 'Deactivated' },
                { value: 'expired', label: 'Expired' },
              ]}
            />
          </div>
        </div>
      </GlassCard>

      {/* Table QR Grid */}
      {scopedRecords.length === 0 ? (
        <GlassCard className="p-8 text-center space-y-3">
          <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
            No table QR records match your filter.
          </p>
          <CrystalSecondaryButton
            size="sm"
            onClick={() => {
              setSearchQuery('');
              setSectionFilter('All');
              setStatusFilter('all');
            }}
          >
            Reset Filters
          </CrystalSecondaryButton>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {scopedRecords.map((rec) => {
            const url = getCanonicalUrl(rec);
            const relPath = getRelativePath(rec);
            const badge = STATUS_BADGE[rec.status];
            const identifier = formatRestoraTableIdentifier(rec.restaurantName, rec.tableNumber);

            return (
              <GlassCard
                key={rec.id}
                variant="strong"
                className="p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] truncate">
                        {rec.restaurantName}
                      </p>
                      <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        Table {rec.tableNumber} · {rec.tableName}
                      </h3>
                      <p className="text-[11px] text-[var(--role-text-muted)]">
                        {rec.section} · {rec.capacity} seats · {rec.branchName}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold shrink-0 ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <p className="font-mono text-[10px] text-[var(--role-text-muted)] truncate">
                    {identifier}
                  </p>
                </div>

                {/* QR Preview Box */}
                <div className="flex flex-col items-center">
                  <div
                    className={`p-3 rounded-2xl bg-white border border-[#6F4E37]/15 shadow-sm transition-opacity ${
                      rec.status !== 'active' ? 'opacity-45' : ''
                    }`}
                  >
                    <QRCodeSVG
                      data-qr-svg-id={rec.id}
                      value={url}
                      size={132}
                      fgColor="#3B281B"
                      bgColor="#FFFFFF"
                    />
                  </div>
                  <p className="mt-2 font-mono text-[10px] text-[var(--role-text-muted)] truncate max-w-full">
                    Token: {rec.token}
                  </p>
                </div>

                {/* Actions */}
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    <CrystalSecondaryButton
                      size="sm"
                      leftIcon={<Eye className="h-3 w-3" />}
                      onClick={() => setPreviewRecord(rec)}
                    >
                      View
                    </CrystalSecondaryButton>
                    <CrystalSecondaryButton
                      size="sm"
                      leftIcon={<Download className="h-3 w-3" />}
                      onClick={() => handleDownloadSingleSvg(rec)}
                    >
                      SVG
                    </CrystalSecondaryButton>
                    <CrystalSecondaryButton
                      size="sm"
                      leftIcon={<Printer className="h-3 w-3" />}
                      onClick={() => openPrintTents([rec])}
                    >
                      Tent
                    </CrystalSecondaryButton>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <CrystalSecondaryButton
                      size="sm"
                      leftIcon={<RefreshCw className="h-3 w-3" />}
                      onClick={() => {
                        const updated = regenerateToken(rec.id);
                        toast({
                          title: `Regenerated QR for Table ${rec.tableNumber}`,
                          description: updated ? `New token: ${updated.token}` : undefined,
                          variant: 'success',
                        });
                      }}
                    >
                      Regenerate
                    </CrystalSecondaryButton>
                    <CrystalSecondaryButton
                      size="sm"
                      leftIcon={
                        rec.status === 'active' ? (
                          <Ban className="h-3 w-3" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )
                      }
                      onClick={() => {
                        const nextStatus: QrRecordStatus =
                          rec.status === 'active' ? 'deactivated' : 'active';
                        setQrStatus(rec.id, nextStatus);
                        toast({
                          title: `Table ${rec.tableNumber} QR ${
                            nextStatus === 'active' ? 'activated' : 'deactivated'
                          }`,
                          variant: 'info',
                        });
                      }}
                    >
                      {rec.status === 'active' ? 'Deactivate' : 'Activate'}
                    </CrystalSecondaryButton>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(url);
                        toast({
                          title: `Copied QR URL for Table ${rec.tableNumber}`,
                          variant: 'info',
                        });
                      }}
                      className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                      <span>Copy Link</span>
                    </button>

                    <Link
                      to={relPath}
                      className="text-[11px] font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Open Menu</span>
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Individual QR Preview Modal */}
      <GlassModal
        open={Boolean(previewRecord)}
        onClose={() => setPreviewRecord(null)}
        title={
          previewRecord
            ? `${previewRecord.restaurantName} · Table ${previewRecord.tableNumber}`
            : 'QR Preview'
        }
        subtitle={
          previewRecord
            ? formatRestoraTableIdentifier(
                previewRecord.restaurantName,
                previewRecord.tableNumber
              )
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        {previewRecord && (
          <div ref={qrSvgContainerRef} className="space-y-4 text-center">
            <div className="inline-block p-4 rounded-3xl bg-white border border-[#6F4E37]/20 shadow-md">
              <QRCodeSVG
                value={getCanonicalUrl(previewRecord)}
                size={210}
                fgColor="#3B281B"
                bgColor="#FFFFFF"
              />
            </div>

            <div className="rounded-2xl p-3.5 bg-[#E6E0F0]/60 dark:bg-white/6 text-left space-y-1 text-xs">
              <p>
                <strong>Branch:</strong> {previewRecord.branchName}
              </p>
              <p>
                <strong>Table:</strong> {previewRecord.tableNumber} ({previewRecord.section})
              </p>
              <p>
                <strong>Demo Token:</strong>{' '}
                <span className="font-mono">{previewRecord.token}</span>
              </p>
              <p className="break-all font-mono text-[10px] text-[var(--role-text-muted)] pt-1">
                {getCanonicalUrl(previewRecord)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <CrystalSecondaryButton
                size="sm"
                onClick={() => {
                  setQrStatus(
                    previewRecord.id,
                    previewRecord.status === 'expired' ? 'active' : 'expired'
                  );
                  setPreviewRecord((prev) =>
                    prev
                      ? { ...prev, status: prev.status === 'expired' ? 'active' : 'expired' }
                      : null
                  );
                }}
              >
                {previewRecord.status === 'expired' ? 'Restore Active' : 'Test Expired State'}
              </CrystalSecondaryButton>
              <Link
                to={getRelativePath(previewRecord)}
                className="h-9 px-3 rounded-2xl crystal-mocha-surface text-xs font-bold text-white inline-flex items-center justify-center gap-1.5"
              >
                <span>Test Scan Page</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </GlassModal>

      {/* Table-Tent Print Format Modal */}
      <GlassModal
        open={tableTentOpen}
        onClose={() => setTableTentOpen(false)}
        title="RESTORA Table-Tent Print Layout"
        subtitle={`${selectedRestaurant.name} · ${tableTentRecords.length} table tent(s)`}
        maxWidthClass="max-w-4xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
            <p className="text-xs text-[var(--role-text-muted)]">
              Print-ready table tents formatted with RESTORA branding, restaurant name, table
              number, and unique table QR URL.
            </p>
            <CrystalPrimaryButton
              size="sm"
              leftIcon={<Printer className="h-4 w-4" />}
              onClick={() => window.print()}
            >
              Print Table Tents
            </CrystalPrimaryButton>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-h-[65vh] overflow-y-auto pr-1">
            {tableTentRecords.map((rec) => (
              <div
                key={`tent-${rec.id}`}
                className="rounded-3xl p-6 bg-gradient-to-b from-[#F7F6F4] to-[#E6E0F0]/65 border border-[#6F4E37]/25 text-center space-y-3 text-[#2C1E15]"
              >
                <div className="flex justify-center">
                  <RestoraLogo size="sm" />
                </div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#6F4E37]">
                  Scan For Table Digital Menu
                </p>
                <h3 className="text-lg font-extrabold">{rec.restaurantName}</h3>
                <p className="text-xs text-[#4A3323]">
                  {rec.branchName} · <strong>Table {rec.tableNumber}</strong> ({rec.section})
                </p>
                <div className="inline-block p-3 rounded-2xl bg-white border border-[#6F4E37]/20 shadow-sm">
                  <QRCodeSVG
                    value={getCanonicalUrl(rec)}
                    size={140}
                    fgColor="#3B281B"
                    bgColor="#FFFFFF"
                  />
                </div>
                <p className="text-[11px] font-semibold text-[#5A3E2B]">
                  Browse Menu · Customize Dishes · Track Kitchen Live
                </p>
                <p className="font-mono text-[9px] text-[#6F4E37]/75 break-all">
                  {formatRestoraTableIdentifier(rec.restaurantName, rec.tableNumber)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </GlassModal>
    </div>
  );
};
