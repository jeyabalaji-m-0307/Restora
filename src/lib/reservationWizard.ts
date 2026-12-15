import type { Restaurant } from '../types';

export type ReservationWizardStepId = 'schedule' | 'seating' | 'review' | 'confirmed';

export interface ReservationWizardDraft {
  restaurantId: string;
  date: string;
  partySize: number;
  timeSlot: string;
  tableId: string | null;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests?: string;
}

export interface ReservationStepDescriptor {
  id: ReservationWizardStepId;
  number: number;
  shortLabel: string;
  title: string;
  subtitle: string;
}

export const RESERVATION_WIZARD_STEPS: ReservationStepDescriptor[] = [
  {
    id: 'schedule',
    number: 1,
    shortLabel: 'Date & Guests',
    title: 'Choose Date & Party',
    subtitle: 'Select venue, date, and guest count',
  },
  {
    id: 'seating',
    number: 2,
    shortLabel: 'Time & Table',
    title: 'Select Time & Table',
    subtitle: 'Pick an open slot and floor table',
  },
  {
    id: 'review',
    number: 3,
    shortLabel: 'Review',
    title: 'Guest Details & Review',
    subtitle: 'Confirm contact details and preferences',
  },
  {
    id: 'confirmed',
    number: 4,
    shortLabel: 'Confirmed',
    title: 'Reservation Confirmed',
    subtitle: 'Your table is reserved and ready',
  },
];

export interface StepValidationResult {
  valid: boolean;
  reason?: string;
}

export function validateReservationStep(
  step: ReservationWizardStepId,
  draft: ReservationWizardDraft
): StepValidationResult {
  if (step === 'schedule') {
    if (!draft.restaurantId.trim()) {
      return { valid: false, reason: 'Select a restaurant to continue.' };
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) {
      return { valid: false, reason: 'Choose a valid reservation date.' };
    }
    if (!Number.isInteger(draft.partySize) || draft.partySize < 1 || draft.partySize > 20) {
      return { valid: false, reason: 'Guest count must be between 1 and 20.' };
    }
    return { valid: true };
  }

  if (step === 'seating') {
    const prev = validateReservationStep('schedule', draft);
    if (!prev.valid) return prev;
    if (!draft.timeSlot.trim()) {
      return { valid: false, reason: 'Select an available dining time slot.' };
    }
    return { valid: true };
  }

  if (step === 'review') {
    const prev = validateReservationStep('seating', draft);
    if (!prev.valid) return prev;
    if (draft.guestName.trim().length < 2) {
      return { valid: false, reason: 'Enter the primary guest name.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.guestEmail.trim())) {
      return { valid: false, reason: 'Enter a valid email address.' };
    }
    if (draft.guestPhone.trim().length < 7) {
      return { valid: false, reason: 'Enter a reachable phone number.' };
    }
    return { valid: true };
  }

  return { valid: true };
}

export function getNextReservationStep(
  current: ReservationWizardStepId
): ReservationWizardStepId {
  const order: ReservationWizardStepId[] = ['schedule', 'seating', 'review', 'confirmed'];
  const idx = order.indexOf(current);
  return idx >= 0 && idx < order.length - 1 ? order[idx + 1] : current;
}

export function getPreviousReservationStep(
  current: ReservationWizardStepId
): ReservationWizardStepId {
  const order: ReservationWizardStepId[] = ['schedule', 'seating', 'review', 'confirmed'];
  const idx = order.indexOf(current);
  return idx > 0 ? order[idx - 1] : current;
}

export function getRelatedRestaurants(
  current: Restaurant,
  allRestaurants: Restaurant[],
  limit = 3
): Restaurant[] {
  const candidates = allRestaurants.filter((r) => r.id !== current.id);
  const scored = candidates.map((candidate) => {
    let score = 0;
    if (candidate.cuisine.toLowerCase() === current.cuisine.toLowerCase()) score += 4;
    if (candidate.city.toLowerCase() === current.city.toLowerCase()) score += 3;
    if (Math.abs(candidate.price_tier - current.price_tier) <= 1) score += 1;
    score += (candidate.rating_avg ?? 4.5) * 0.4;
    return { candidate, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(0, limit))
    .map((entry) => entry.candidate);
}

export interface VenueFacility {
  id: string;
  label: string;
  detail: string;
}

export function getVenueFacilities(restaurant: Restaurant): VenueFacility[] {
  const facilities: VenueFacility[] = [
    {
      id: 'qr-menu',
      label: 'Contactless QR Menu',
      detail: 'Live table ordering & kitchen status tracking',
    },
    {
      id: 'valet',
      label: 'Complimentary Valet',
      detail: 'Dedicated arrival concierge at the main porch',
    },
    {
      id: 'private-dining',
      label: 'Private Dining Suites',
      detail: 'Curated tasting spaces for 8–24 guests',
    },
    {
      id: 'accessibility',
      label: 'Step-Free Access',
      detail: 'Wheelchair-friendly entrance & table spacing',
    },
  ];

  const hay = `${restaurant.name} ${restaurant.description ?? ''} ${restaurant.neighborhood ?? ''} ${restaurant.cuisine}`.toLowerCase();

  if (hay.includes('lake') || hay.includes('rooftop') || hay.includes('coastal') || hay.includes('terrace')) {
    facilities.unshift({
      id: 'scenic-terrace',
      label: 'Open-Air Scenic Terrace',
      detail: 'Sunset views with ambient lantern lighting',
    });
  } else {
    facilities.unshift({
      id: 'sommelier',
      label: 'Artisanal Beverage Bar',
      detail: 'Botanical infusions, spice elixirs & cellar pairings',
    });
  }

  if (restaurant.price_tier >= 3) {
    facilities.push({
      id: 'live-kitchen',
      label: 'Chef Tasting Counter',
      detail: 'Interactive seasonal tasting courses',
    });
  }

  return facilities.slice(0, 6);
}

export interface PortalSearchItem {
  label: string;
  to: string;
  keywords?: string[];
}

export function filterPortalQuickLinks<T extends PortalSearchItem>(
  query: string,
  items: T[]
): T[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return items;
  return items.filter((item) => {
    const labelMatch = item.label.toLowerCase().includes(normalized);
    const pathMatch = item.to.toLowerCase().includes(normalized);
    const keywordMatch = (item.keywords ?? []).some((k) =>
      k.toLowerCase().includes(normalized)
    );
    return labelMatch || pathMatch || keywordMatch;
  });
}
