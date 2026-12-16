import React, { useEffect, useState } from 'react';
import { Check, Save } from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassInput,
  GlassModal,
  LiquidGlassSelect,
} from '../crystal';
import {
  validateCustomerProfileEdit,
  type CustomerProfileData,
  type ProfileEditInput,
} from '../../services/payments/paymentRules';
import { normalizeToE164Phone } from '../../lib/indianPhone';

const CUISINE_OPTIONS = [
  { value: 'Rajasthani Royal & Coastal Indian', label: 'Rajasthani Royal & Coastal Indian' },
  { value: 'North Indian & Tandoor', label: 'North Indian & Tandoor' },
  { value: 'South Indian Heritage Thali', label: 'South Indian Heritage Thali' },
  { value: 'Mughlai & Awadhi Fine Dining', label: 'Mughlai & Awadhi Fine Dining' },
  { value: 'Modern Indian Tasting', label: 'Modern Indian Tasting' },
  { value: 'Mediterranean & Artisanal Italian', label: 'Mediterranean & Artisanal Italian' },
];

const DIETARY_CHOICES = [
  'Vegetarian Friendly',
  'Plant-Based / Vegan',
  'Jain Preparation',
  'Gluten-Conscious',
  'Chef Tasting Menus',
  'Low Spice Option',
  'Nut-Free Kitchen',
];

export interface EditProfileModalProps {
  open: boolean;
  onClose: () => void;
  customer: CustomerProfileData;
  onSave: (patch: Partial<CustomerProfileData>) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  open,
  onClose,
  customer,
  onSave,
}) => {
  const [form, setForm] = useState<ProfileEditInput>({
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    dateOfBirth: customer.dateOfBirth,
    location: customer.location,
    favouriteCuisine: customer.favouriteCuisine,
  });
  const [dietary, setDietary] = useState<string[]>(customer.dietaryPreferences);
  const [errors, setErrors] = useState<Partial<Record<keyof ProfileEditInput, string>>>({});

  useEffect(() => {
    if (!open) return;
    setForm({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      dateOfBirth: customer.dateOfBirth,
      location: customer.location,
      favouriteCuisine: customer.favouriteCuisine,
    });
    setDietary(customer.dietaryPreferences);
    setErrors({});
  }, [customer, open]);

  const toggleDietary = (item: string) => {
    setDietary((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateCustomerProfileEdit(form);
    const phoneCheck = form.phone.trim() ? normalizeToE164Phone(form.phone, '+91') : null;
    if (!result.valid || (phoneCheck && !phoneCheck.valid)) {
      setErrors({
        ...result.errors,
        ...(phoneCheck && !phoneCheck.valid && phoneCheck.error ? { phone: phoneCheck.error } : {}),
      });
      return;
    }
    onSave({
      name: form.name.trim(),
      email: form.email.trim(),
      phone: phoneCheck?.e164 ?? form.phone.trim(),
      dateOfBirth: form.dateOfBirth,
      location: form.location.trim(),
      favouriteCuisine: form.favouriteCuisine.trim(),
      dietaryPreferences: dietary,
    });
    onClose();
  };

  return (
    <GlassModal
      open={open}
      onClose={onClose}
      title="Edit Personal Information"
      subtitle="Update your RESTORA diner details and culinary preferences."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <GlassInput
            label="Full Name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={errors.name}
            required
          />
          <GlassInput
            label="Email Address (Verified Account)"
            type="email"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            disabled={Boolean(customer.id && !customer.id.startsWith('demo-') && !customer.id.startsWith('RST-'))}
            error={errors.email}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <GlassInput
            label="Phone Number"
            type="tel"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            error={errors.phone}
            required
          />
          <GlassInput
            label="Date of Birth"
            type="date"
            value={form.dateOfBirth}
            onChange={(e) => setForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
            error={errors.dateOfBirth}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <GlassInput
            label="Location / City"
            value={form.location}
            onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
            error={errors.location}
            required
          />
          <LiquidGlassSelect
            label="Favourite Cuisine"
            value={form.favouriteCuisine}
            options={CUISINE_OPTIONS}
            onChange={(val) => setForm((f) => ({ ...f, favouriteCuisine: val }))}
          />
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-[#4A3323] dark:text-[#E6E0F0]">
            Dietary Preferences
          </span>
          <div className="flex flex-wrap gap-2">
            {DIETARY_CHOICES.map((choice) => {
              const selected = dietary.includes(choice);
              return (
                <button
                  key={choice}
                  type="button"
                  onClick={() => toggleDietary(choice)}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    selected
                      ? 'crystal-mocha-surface text-white'
                      : 'bg-white/65 dark:bg-white/8 text-[#4A3323] dark:text-[#E5E4E2] border border-[#6F4E37]/15 dark:border-white/15 hover:border-[#6F4E37]/40'
                  }`}
                >
                  {selected && <Check className="h-3 w-3" />}
                  <span>{choice}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#6F4E37]/12 dark:border-white/10">
          <CrystalSecondaryButton size="sm" onClick={onClose}>
            Cancel
          </CrystalSecondaryButton>
          <CrystalPrimaryButton
            type="submit"
            size="sm"
            leftIcon={<Save className="h-3.5 w-3.5" />}
          >
            Save Changes
          </CrystalPrimaryButton>
        </div>
      </form>
    </GlassModal>
  );
};
