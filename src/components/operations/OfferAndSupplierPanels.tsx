import React, { useState } from 'react';
import {
  CheckCircle2,
  PauseCircle,
  Phone,
  Plus,
  Send,
  Tag,
  Truck,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassModal,
} from '../crystal';
import { useToast } from '../ui';
import { useRestora3Ecosystem } from '../../hooks/useRestora3Ecosystem';

export const OffersManagementPanel: React.FC<{ scopeLabel?: string }> = ({
  scopeLabel = 'Partner Dining Privileges',
}) => {
  const { toast } = useToast();
  const { platformOffers, createPlatformOffer, togglePlatformOfferStatus } =
    useRestora3Ecosystem();
  const [modalOpen, setModalOpen] = useState(false);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [restaurantScope, setRestaurantScope] = useState('All Flagship Venues');
  const [discountLabel, setDiscountLabel] = useState('15% OFF (Demo)');
  const [validUntil, setValidUntil] = useState('31 Aug 2026');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !title.trim()) return;
    createPlatformOffer({
      code: code.trim().toUpperCase(),
      title: title.trim(),
      restaurantScope: restaurantScope.trim(),
      discountLabel: discountLabel.trim(),
      validUntil: validUntil.trim(),
      status: 'active',
    });
    toast({ title: `Offer ${code.trim().toUpperCase()} published`, variant: 'success' });
    setCode('');
    setTitle('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5" data-testid="offers-management-panel">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5" />
            {scopeLabel}
          </p>
          <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Offer &amp; Promotion Manager
          </h2>
        </div>
        <CrystalPrimaryButton
          size="sm"
          onClick={() => setModalOpen(true)}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Create Offer
        </CrystalPrimaryButton>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {platformOffers.map((offer) => (
          <GlassCard key={offer.id} variant="strong" className="p-5 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-xl bg-[#E6E0F0]/85 dark:bg-white/12 text-[#4A3323] dark:text-[#E6E0F0]">
                  {offer.code}
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                    offer.status === 'active'
                      ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/18 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {offer.status === 'active' ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <PauseCircle className="h-3 w-3" />
                  )}
                  {offer.status}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {offer.title}
              </h3>
              <p className="text-xs text-[var(--role-text-muted)]">
                {offer.restaurantScope} · Valid until {offer.validUntil}
              </p>
            </div>

            <div className="pt-3 border-t border-[#6F4E37]/12 dark:border-white/10 flex items-center justify-between gap-2 text-xs">
              <span className="font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] tabular-nums">
                {offer.discountLabel} · {offer.redemptions} uses
              </span>
              <CrystalSecondaryButton
                size="sm"
                onClick={() => {
                  togglePlatformOfferStatus(offer.id);
                  toast({
                    title: `${offer.code} ${offer.status === 'active' ? 'paused' : 'activated'}`,
                    variant: 'info',
                  });
                }}
              >
                {offer.status === 'active' ? 'Pause' : 'Activate'}
              </CrystalSecondaryButton>
            </div>
          </GlassCard>
        ))}
      </div>

      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Publish Dining Offer"
        subtitle="Creates a demo promotional campaign visible across Owner & Admin portals"
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <GlassInput
              label="Promo Code"
              placeholder="e.g., MONSOON20"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
            <GlassInput
              label="Discount Badge"
              value={discountLabel}
              onChange={(e) => setDiscountLabel(e.target.value)}
              required
            />
          </div>
          <GlassInput
            label="Campaign Title"
            placeholder="e.g., 20% Off Monsoon Courtyard Tasting"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <GlassInput
              label="Venue Scope"
              value={restaurantScope}
              onChange={(e) => setRestaurantScope(e.target.value)}
              required
            />
            <GlassInput
              label="Valid Until"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <CrystalSecondaryButton type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit">Publish Offer</CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
};

export const SuppliersDirectoryPanel: React.FC = () => {
  const { toast } = useToast();
  const { suppliers, addSupplier, createRestockOrder } = useRestora3Ecosystem();
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Spices & Dry');
  const [city, setCity] = useState('Udaipur');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('+91 98290 00000');

  const handleAddSupplier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !contactName.trim()) return;
    addSupplier({
      name: name.trim(),
      category: category.trim(),
      city: city.trim(),
      contactName: contactName.trim(),
      phone: phone.trim(),
      leadTimeHours: 10,
      reliabilityPct: 97,
    });
    toast({ title: `Added supplier ${name.trim()}`, variant: 'success' });
    setName('');
    setContactName('');
    setAddOpen(false);
  };

  return (
    <GlassCard variant="strong" className="p-5 space-y-4" data-testid="suppliers-panel">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#6F4E37] dark:text-[#E6E0F0] inline-flex items-center gap-1.5">
            <Truck className="h-3.5 w-3.5" />
            Verified Kitchen Suppliers
          </p>
          <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
            Supplier Directory &amp; One-Tap Restock POs
          </h3>
        </div>
        <CrystalSecondaryButton
          size="sm"
          onClick={() => setAddOpen(true)}
          leftIcon={<Plus className="h-3.5 w-3.5" />}
        >
          Add Supplier
        </CrystalSecondaryButton>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {suppliers.map((sup) => (
          <div
            key={sup.id}
            className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/14 dark:border-white/10 space-y-2.5 flex flex-col justify-between"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                  {sup.category}
                </span>
                <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {sup.reliabilityPct}% On-Time
                </span>
              </div>
              <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {sup.name}
              </p>
              <p className="text-[11px] text-[var(--role-text-muted)]">
                {sup.contactName} · {sup.city} · {sup.leadTimeHours}h lead
              </p>
              <p className="text-[11px] text-[var(--role-text-muted)] inline-flex items-center gap-1">
                <Phone className="h-3 w-3" />
                {sup.phone}
              </p>
              {sup.lastOrderNote && (
                <p className="text-[10px] text-[#6F4E37] dark:text-[#E6E0F0] font-semibold pt-1">
                  {sup.lastOrderNote}
                </p>
              )}
            </div>

            <CrystalPrimaryButton
              size="sm"
              leftIcon={<Send className="h-3.5 w-3.5" />}
              onClick={() => {
                createRestockOrder(sup.id, `Standard par restock (${sup.category})`);
                toast({
                  title: `Purchase order dispatched to ${sup.name}`,
                  description: 'Recorded in Unified Activity Timeline (demo simulation).',
                  variant: 'success',
                });
              }}
            >
              Send Restock PO
            </CrystalPrimaryButton>
          </div>
        ))}
      </div>

      <GlassModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Kitchen Supplier"
      >
        <form onSubmit={handleAddSupplier} className="space-y-3.5">
          <GlassInput
            label="Supplier Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <GlassInput
              label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            />
            <GlassInput
              label="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <GlassInput
              label="Contact Person"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              required
            />
            <GlassInput
              label="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <CrystalSecondaryButton type="button" onClick={() => setAddOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit">Save Supplier</CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>
    </GlassCard>
  );
};
