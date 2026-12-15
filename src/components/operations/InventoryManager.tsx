import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  History,
  Leaf,
  Package,
  Plus,
  Sparkles,
  Trash2,
  Truck,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassModal,
  GlassSearchBar,
  GlassStatCard,
  LiquidGlassSelect,
  LiquidGlassTabs,
} from '../crystal';
import { useToast } from '../ui';
import { formatINR } from '../../data/indianDemoData';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';
import {
  useRestoraEcosystem,
  type InventoryItem,
} from '../../hooks/useRestoraEcosystem';
import { computeInventoryOverview } from '../../services/ecosystem/ecosystemRules';
import {
  getNextPurchaseRequestAction,
  type PurchaseRequestRecord,
} from '../../services/operations/operationsCommandRules';
import { DemandForecastAndMenuIntel } from './DemandForecastAndMenuIntel';
import { SuppliersDirectoryPanel } from './OfferAndSupplierPanels';
import { SustainabilityWasteTracker } from './SustainabilityWasteTracker';

const CATEGORIES: InventoryItem['category'][] = [
  'Spices & Dry',
  'Dairy & Cheese',
  'Fresh Produce',
  'Meats & Seafood',
  'Beverages',
];

const UNITS: InventoryItem['unit'][] = ['kg', 'L', 'pcs', 'packs'];

export const InventoryManager: React.FC = () => {
  const { toast } = useToast();
  const {
    inventoryItems,
    stockLogs,
    addInventoryItem,
    updateInventoryItem,
    deleteInventoryItem,
    adjustInventoryStock,
  } = useRestoraEcosystem();

  const {
    suppliers,
    purchaseRequests,
    createPurchaseRequest,
    updatePurchaseRequestStatus,
  } = useRestora3Ecosystem();

  const [activeSubTab, setActiveSubTab] = useState<
    'stock' | 'purchase_requests' | 'suppliers' | 'waste' | 'forecast'
  >('stock');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Purchase Request Modal
  const [poModalOpen, setPoModalOpen] = useState(false);
  const [poIngredientId, setPoIngredientId] = useState(inventoryItems[0]?.id ?? '');
  const [poSupplierId, setPoSupplierId] = useState(suppliers[0]?.id ?? '');
  const [poQuantity, setPoQuantity] = useState('10');
  const [poNotes, setPoNotes] = useState('');

  // Add / Edit Modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState<InventoryItem['category']>('Spices & Dry');
  const [formQty, setFormQty] = useState('10');
  const [formUnit, setFormUnit] = useState<InventoryItem['unit']>('kg');
  const [formMinStock, setFormMinStock] = useState('5');
  const [formPrice, setFormPrice] = useState('450');
  const [formSupplier, setFormSupplier] = useState('');

  // Adjust Stock Modal
  const [adjustTarget, setAdjustTarget] = useState<InventoryItem | null>(null);
  const [adjustType, setAdjustType] = useState<'stock_in' | 'stock_out'>('stock_in');
  const [adjustQty, setAdjustQty] = useState('5');
  const [adjustNote, setAdjustNote] = useState('');

  const overview = useMemo(
    () => computeInventoryOverview(inventoryItems),
    [inventoryItems]
  );

  const filteredItems = useMemo(
    () =>
      inventoryItems.filter((item) => {
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (statusFilter !== 'all' && item.status !== statusFilter) return false;
        if (query.trim()) {
          const hay = `${item.name} ${item.supplier} ${item.category}`.toLowerCase();
          if (!hay.includes(query.trim().toLowerCase())) return false;
        }
        return true;
      }),
    [categoryFilter, inventoryItems, query, statusFilter]
  );

  const lowOrOutItems = useMemo(
    () => inventoryItems.filter((i) => i.status === 'low_stock' || i.status === 'out_of_stock'),
    [inventoryItems]
  );

  const openAddModal = () => {
    setEditingItem(null);
    setFormName('');
    setFormCategory('Spices & Dry');
    setFormQty('10');
    setFormUnit('kg');
    setFormMinStock('5');
    setFormPrice('450');
    setFormSupplier('');
    setItemModalOpen(true);
  };

  const openEditModal = (item: InventoryItem) => {
    setEditingItem(item);
    setFormName(item.name);
    setFormCategory(item.category);
    setFormQty(String(item.quantity));
    setFormUnit(item.unit);
    setFormMinStock(String(item.minimumStock));
    setFormPrice(String(item.purchasePriceInr));
    setFormSupplier(item.supplier);
    setItemModalOpen(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formSupplier.trim()) return;
    const payload = {
      name: formName.trim(),
      category: formCategory,
      quantity: Math.max(0, Number(formQty) || 0),
      unit: formUnit,
      minimumStock: Math.max(1, Number(formMinStock) || 1),
      purchasePriceInr: Math.max(10, Number(formPrice) || 100),
      supplier: formSupplier.trim(),
    };

    if (editingItem) {
      updateInventoryItem(editingItem.id, payload);
      toast({ title: `Updated ${payload.name}`, variant: 'success' });
    } else {
      addInventoryItem(payload);
      toast({ title: `Added ${payload.name} to Inventory`, variant: 'success' });
    }
    setItemModalOpen(false);
  };

  const handleConfirmAdjustment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const delta = Math.max(1, Number(adjustQty) || 1);
    const result = adjustInventoryStock(adjustTarget.id, delta, adjustType, adjustNote);
    if (result) {
      toast({
        title: `${adjustType === 'stock_in' ? 'Restocked' : 'Logged Usage'}: ${result.itemName}`,
        description:
          result.status === 'low_stock' || result.status === 'out_of_stock'
            ? `Alert: Status is now ${result.status.replace('_', ' ')}`
            : 'Stock level updated in local ledger.',
        variant: result.status === 'out_of_stock' ? 'info' : 'success',
      });
    }
    setAdjustTarget(null);
    setAdjustNote('');
  };

  const handleCreatePurchaseRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const ingredient = inventoryItems.find((i) => i.id === poIngredientId) ?? inventoryItems[0];
    const supplier = suppliers.find((s) => s.id === poSupplierId) ?? suppliers[0];
    if (!ingredient || !supplier) return;
    const qty = Math.max(1, Number(poQuantity) || 5);
    const created = createPurchaseRequest({
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      supplierId: supplier.id,
      supplierName: supplier.name,
      quantity: qty,
      unit: ingredient.unit,
      estimatedCostInr: qty * ingredient.purchasePriceInr,
      notes: poNotes.trim() || 'Replenishment request from Smart Inventory',
    });
    toast({
      title: `Purchase Request ${created.poNumber} submitted`,
      description: `${qty} ${ingredient.unit} ${ingredient.name} requested from ${supplier.name}.`,
      variant: 'success',
    });
    setPoNotes('');
    setPoModalOpen(false);
  };

  const handleAdvancePurchaseRequest = (po: PurchaseRequestRecord) => {
    const action = getNextPurchaseRequestAction(po.status);
    if (!action) return;
    updatePurchaseRequestStatus(po.id, action.nextStatus);
    if (action.nextStatus === 'received' && po.ingredientId) {
      adjustInventoryStock(
        po.ingredientId,
        po.quantity,
        'stock_in',
        `Received ${po.poNumber} from ${po.supplierName}`
      );
      toast({
        title: `${po.poNumber} received & restocked`,
        description: `Added +${po.quantity} ${po.unit} ${po.ingredientName} to mock branch inventory.`,
        variant: 'success',
      });
    } else {
      toast({
        title: `${po.poNumber} approved`,
        description: 'Ready for delivery receiving and automatic pantry restock.',
        variant: 'info',
      });
    }
  };

  return (
    <div className="space-y-5" data-testid="inventory-manager">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0]">
            Inventory, Procurement, Waste &amp; Demand Intelligence
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Inventory &amp; Supplier Management
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CrystalSecondaryButton
            size="sm"
            data-testid="inventory-new-po-btn"
            onClick={() => {
              setPoIngredientId(inventoryItems[0]?.id ?? '');
              setPoSupplierId(suppliers[0]?.id ?? '');
              setPoModalOpen(true);
            }}
            leftIcon={<ClipboardCheck className="h-4 w-4" />}
          >
            New Purchase Request
          </CrystalSecondaryButton>
          <CrystalPrimaryButton
            size="sm"
            data-testid="inventory-add-btn"
            onClick={openAddModal}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add Ingredient
          </CrystalPrimaryButton>
        </div>
      </div>

      {/* Unified Section E Sub-Navigation */}
      <LiquidGlassTabs
        layoutGroupId="inventory-hub-tabs"
        size="sm"
        activeId={activeSubTab}
        onChange={(id) =>
          setActiveSubTab(
            id as 'stock' | 'purchase_requests' | 'suppliers' | 'waste' | 'forecast'
          )
        }
        tabs={[
          {
            id: 'stock',
            label: 'Stock & History',
            icon: <Package className="h-3.5 w-3.5" />,
            count: inventoryItems.length,
          },
          {
            id: 'purchase_requests',
            label: 'Purchase Requests',
            icon: <ClipboardCheck className="h-3.5 w-3.5" />,
            count: purchaseRequests.filter((p) => p.status !== 'received' && p.status !== 'cancelled').length,
          },
          {
            id: 'suppliers',
            label: 'Suppliers',
            icon: <Truck className="h-3.5 w-3.5" />,
            count: suppliers.length,
          },
          {
            id: 'waste',
            label: 'Waste Tracking',
            icon: <Leaf className="h-3.5 w-3.5" />,
          },
          {
            id: 'forecast',
            label: 'Demo Forecasts',
            icon: <Sparkles className="h-3.5 w-3.5" />,
          },
        ]}
      />

      {activeSubTab === 'purchase_requests' && (
        <GlassCard variant="strong" className="p-5 space-y-4" data-testid="purchase-requests-panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                Supplier Purchase Requests (PO Workflow)
              </h3>
              <p className="text-xs text-[var(--role-text-muted)]">
                Approve pending procurement orders and mark deliveries received to automatically increment ingredient stock and log stock-in history.
              </p>
            </div>
            <CrystalPrimaryButton
              size="sm"
              onClick={() => setPoModalOpen(true)}
              leftIcon={<Plus className="h-3.5 w-3.5" />}
            >
              Create PO
            </CrystalPrimaryButton>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#6F4E37]/12 dark:border-white/10 text-[10px] font-extrabold uppercase tracking-wider text-[var(--role-text-muted)]">
                <tr>
                  <th className="py-2.5 pr-3">PO #</th>
                  <th className="py-2.5 px-3">Ingredient &amp; Qty</th>
                  <th className="py-2.5 px-3">Supplier</th>
                  <th className="py-2.5 px-3">Est. Cost</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 pl-3 text-right">Workflow Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
                {purchaseRequests.map((po) => {
                  const action = getNextPurchaseRequestAction(po.status);
                  return (
                    <tr key={po.id} data-testid={`po-row-${po.poNumber}`}>
                      <td className="py-3 pr-3 font-mono font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                        {po.poNumber}
                        <p className="text-[10px] font-sans font-normal text-[var(--role-text-muted)]">
                          {po.requestedAt}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-extrabold">{po.ingredientName}</p>
                        <p className="text-[11px] text-[var(--role-text-muted)] tabular-nums">
                          {po.quantity} {po.unit} {po.notes ? `· ${po.notes}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-3 font-semibold">{po.supplierName}</td>
                      <td className="py-3 px-3 tabular-nums font-extrabold">
                        {formatINR(po.estimatedCostInr)}
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#E6E0F0]/80 dark:bg-white/10 text-[10px] font-extrabold uppercase">
                          {po.status}
                        </span>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        {action ? (
                          <CrystalPrimaryButton
                            size="sm"
                            onClick={() => handleAdvancePurchaseRequest(po)}
                          >
                            {action.label}
                          </CrystalPrimaryButton>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Fulfilled
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {activeSubTab === 'suppliers' && <SuppliersDirectoryPanel />}
      {activeSubTab === 'waste' && <SustainabilityWasteTracker />}
      {activeSubTab === 'forecast' && <DemandForecastAndMenuIntel />}

      {activeSubTab === 'stock' && (
        <>
          {/* Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlassStatCard
          label="Total Ingredients"
          value={String(overview.totalIngredients)}
          sublabel="Tracked pantry SKUs"
          icon={<Package className="h-5 w-5" />}
          accent="mocha"
        />
        <GlassStatCard
          label="In Stock"
          value={String(overview.inStockCount)}
          sublabel="Above par threshold"
          accent="silver"
        />
        <GlassStatCard
          label="Low Stock Alerts"
          value={String(overview.lowStockCount)}
          sublabel="At or below minimum"
          accent="lavender"
        />
        <GlassStatCard
          label="Out of Stock"
          value={String(overview.outOfStockCount)}
          sublabel="Immediate restock needed"
          icon={<AlertTriangle className="h-5 w-5" />}
          accent="mocha"
        />
      </div>

      {/* Low Stock Automatic Alert Banner */}
      {lowOrOutItems.length > 0 && (
        <div
          role="status"
          className="p-4 rounded-2xl bg-amber-500/12 border border-amber-600/30 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-xs">
            <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold text-amber-900 dark:text-amber-200">
                Automatic Pantry Alert: {lowOrOutItems.length} ingredient
                {lowOrOutItems.length === 1 ? '' : 's'} below minimum threshold
              </p>
              <p className="text-amber-800/90 dark:text-amber-200/80 mt-0.5">
                {lowOrOutItems.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(' · ')}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-200">
            Local Threshold Monitor
          </span>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6">
          <GlassSearchBar
            value={query}
            onChange={setQuery}
            placeholder="Search ingredient, category, or supplier..."
          />
        </div>
        <div className="md:col-span-3">
          <LiquidGlassSelect
            value={categoryFilter}
            onChange={setCategoryFilter}
            options={[
              { value: 'all', label: 'All Categories' },
              ...CATEGORIES.map((c) => ({ value: c, label: c })),
            ]}
          />
        </div>
        <div className="md:col-span-3">
          <LiquidGlassSelect
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'in_stock', label: 'In Stock' },
              { value: 'low_stock', label: 'Low Stock' },
              { value: 'out_of_stock', label: 'Out of Stock' },
            ]}
          />
        </div>
      </div>

      {/* Inventory Table */}
      <GlassCard variant="strong" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#6F4E37]/12 dark:border-white/10 bg-[#E6E0F0]/45 dark:bg-white/5 text-[10px] font-extrabold uppercase tracking-wider text-[#4A3323] dark:text-[#E6E0F0]">
              <tr>
                <th className="px-4 py-3">Ingredient</th>
                <th className="px-4 py-3">Stock Level</th>
                <th className="px-4 py-3">Min Par</th>
                <th className="px-4 py-3">Unit Cost</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-white/50 dark:hover:bg-white/[0.03]">
                  <td className="px-4 py-3">
                    <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">{item.name}</p>
                    <p className="text-[11px] text-[var(--role-text-muted)]">
                      {item.category} · Updated {item.lastUpdated}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-extrabold tabular-nums">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[var(--role-text-muted)]">
                    {item.minimumStock} {item.unit}
                  </td>
                  <td className="px-4 py-3 tabular-nums font-semibold">
                    {formatINR(item.purchasePriceInr)}
                  </td>
                  <td className="px-4 py-3 text-[var(--role-text-muted)]">{item.supplier}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                        item.status === 'in_stock'
                          ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                          : item.status === 'low_stock'
                          ? 'bg-amber-500/18 text-amber-800 dark:text-amber-300'
                          : 'bg-rose-500/18 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {item.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustTarget(item);
                          setAdjustType('stock_in');
                          setAdjustQty('5');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#6F4E37]/12 dark:bg-[#6F4E37]/35 text-[#4A3323] dark:text-white font-bold hover:bg-[#6F4E37] hover:text-white transition cursor-pointer"
                      >
                        Adjust
                      </button>
                      <button
                        type="button"
                        aria-label={`Edit ${item.name}`}
                        onClick={() => openEditModal(item)}
                        className="p-1.5 rounded-lg bg-white/70 dark:bg-white/8 hover:bg-[#E6E0F0] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${item.name}`}
                        onClick={() => {
                          deleteInventoryItem(item.id);
                          toast({ title: `Removed ${item.name}`, variant: 'info' });
                        }}
                        className="p-1.5 rounded-lg bg-white/70 dark:bg-white/8 hover:bg-rose-500/20 text-rose-600 dark:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Recent Stock Movement History */}
      <GlassCard variant="strong" className="p-5 space-y-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
          <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Recent Stock Movements (Stock-In / Stock-Out)
          </h3>
        </div>
        <div className="divide-y divide-[#6F4E37]/10 dark:divide-white/8">
          {stockLogs.slice(0, 6).map((log) => (
            <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                {log.type === 'stock_in' ? (
                  <ArrowUpCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                ) : (
                  <ArrowDownCircle className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="font-bold truncate">{log.itemName}</p>
                  <p className="text-[11px] text-[var(--role-text-muted)] truncate">
                    {log.note} · {log.timestamp}
                  </p>
                </div>
              </div>
              <span
                className={`font-extrabold tabular-nums shrink-0 ${
                  log.quantityDelta >= 0
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-[#6F4E37] dark:text-[#E6E0F0]'
                }`}
              >
                {log.quantityDelta >= 0 ? `+${log.quantityDelta}` : log.quantityDelta} {log.unit}
              </span>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* Supplier Directory & One-Tap Restock POs */}
      <SuppliersDirectoryPanel />
        </>
      )}

      {/* New Purchase Request Modal */}
      <GlassModal
        open={poModalOpen}
        onClose={() => setPoModalOpen(false)}
        title="Create Supplier Purchase Request"
        subtitle="Creates a demo PO that restocks inventory upon receipt"
      >
        <form onSubmit={handleCreatePurchaseRequest} className="space-y-3.5">
          <LiquidGlassSelect
            label="Ingredient"
            value={poIngredientId}
            onChange={setPoIngredientId}
            options={inventoryItems.map((i) => ({
              value: i.id,
              label: `${i.name} (${i.quantity} ${i.unit} on hand)`,
              badge: i.status.replace('_', ' '),
            }))}
          />
          <LiquidGlassSelect
            label="Supplier"
            value={poSupplierId}
            onChange={setPoSupplierId}
            options={suppliers.map((s) => ({
              value: s.id,
              label: s.name,
              description: `${s.category} · ${s.leadTimeHours}h lead`,
            }))}
          />
          <GlassInput
            label="Order Quantity"
            type="number"
            min={1}
            value={poQuantity}
            onChange={(e) => setPoQuantity(e.target.value)}
            required
          />
          <GlassInput
            label="Procurement Note"
            placeholder="e.g., Weekend banquet buffer"
            value={poNotes}
            onChange={(e) => setPoNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <CrystalSecondaryButton type="button" onClick={() => setPoModalOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit">Submit Purchase Request</CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>

      {/* Add / Edit Ingredient Modal */}
      <GlassModal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? `Edit ${editingItem.name}` : 'Add Pantry Ingredient'}
      >
        <form onSubmit={handleSaveItem} className="space-y-3.5">
          <GlassInput
            label="Ingredient Name"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <LiquidGlassSelect
              label="Category"
              value={formCategory}
              onChange={(v) => setFormCategory(v as InventoryItem['category'])}
              options={CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <LiquidGlassSelect
              label="Unit"
              value={formUnit}
              onChange={(v) => setFormUnit(v as InventoryItem['unit'])}
              options={UNITS.map((u) => ({ value: u, label: u }))}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <GlassInput
              label="Quantity"
              type="number"
              min={0}
              value={formQty}
              onChange={(e) => setFormQty(e.target.value)}
              required
            />
            <GlassInput
              label="Min Threshold"
              type="number"
              min={1}
              value={formMinStock}
              onChange={(e) => setFormMinStock(e.target.value)}
              required
            />
            <GlassInput
              label="Cost (INR)"
              type="number"
              min={1}
              value={formPrice}
              onChange={(e) => setFormPrice(e.target.value)}
              required
            />
          </div>
          <GlassInput
            label="Supplier Name"
            value={formSupplier}
            onChange={(e) => setFormSupplier(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2 pt-2">
            <CrystalSecondaryButton type="button" onClick={() => setItemModalOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit">
              {editingItem ? 'Save Changes' : 'Add to Pantry'}
            </CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>

      {/* Stock Adjustment Modal */}
      <GlassModal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={adjustTarget ? `Adjust Stock · ${adjustTarget.name}` : 'Adjust Stock'}
        subtitle={
          adjustTarget
            ? `Current balance: ${adjustTarget.quantity} ${adjustTarget.unit} (Min par: ${adjustTarget.minimumStock})`
            : undefined
        }
      >
        {adjustTarget && (
          <form onSubmit={handleConfirmAdjustment} className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setAdjustType('stock_in')}
                className={`h-11 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  adjustType === 'stock_in'
                    ? 'crystal-mocha-surface text-white border-transparent'
                    : 'bg-white/70 dark:bg-white/6 border-[#6F4E37]/15'
                }`}
              >
                + Stock-In (Delivery)
              </button>
              <button
                type="button"
                onClick={() => setAdjustType('stock_out')}
                className={`h-11 rounded-xl text-xs font-extrabold border cursor-pointer ${
                  adjustType === 'stock_out'
                    ? 'crystal-mocha-surface text-white border-transparent'
                    : 'bg-white/70 dark:bg-white/6 border-[#6F4E37]/15'
                }`}
              >
                − Stock-Out (Usage)
              </button>
            </div>

            <GlassInput
              label={`Quantity (${adjustTarget.unit})`}
              type="number"
              min={1}
              value={adjustQty}
              onChange={(e) => setAdjustQty(e.target.value)}
              required
            />
            <GlassInput
              label="Reason / Kitchen Note"
              placeholder="e.g., Morning supplier restock or Dinner prep usage"
              value={adjustNote}
              onChange={(e) => setAdjustNote(e.target.value)}
            />

            <div className="flex justify-end gap-2">
              <CrystalSecondaryButton type="button" onClick={() => setAdjustTarget(null)}>
                Cancel
              </CrystalSecondaryButton>
              <CrystalPrimaryButton type="submit">Apply Adjustment</CrystalPrimaryButton>
            </div>
          </form>
        )}
      </GlassModal>
    </div>
  );
};
