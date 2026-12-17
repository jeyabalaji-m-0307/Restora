export type UserRole = 'super_admin' | 'restaurant_owner' | 'restaurant_staff' | 'customer';

export type RestaurantStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type TableStatus = 'available' | 'occupied' | 'reserved' | 'inactive';
export type ReservationStatus =
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'cancelled'
  | 'completed'
  | 'no_show';
export type StaffRoleType = 'manager' | 'host' | 'waiter' | 'kitchen';
export type DietaryType = 'veg' | 'non_veg' | 'vegan';
export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded' | 'void';
export type ServiceRequestType =
  | 'call_waiter'
  | 'request_water'
  | 'request_assistance'
  | 'request_bill';
export type ServiceRequestStatus = 'open' | 'acknowledged' | 'resolved' | 'cancelled';
export type NotificationType = 'reservation' | 'order' | 'service_request' | 'approval' | 'system';
export type PriceTier = 1 | 2 | 3 | 4;

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  is_active: boolean;
  email_verified?: boolean;
  phone_verified?: boolean;
  phone_verified_at?: string | null;
  account_status?: 'active' | 'pending_verification' | 'suspended' | string;
  created_at: string;
  updated_at: string;
}

export interface OperatingHours {
  id: string;
  restaurant_id: string;
  day_of_week: number; // 0 = Sun .. 6 = Sat
  open_time: string; // HH:MM:SS
  close_time: string;
  is_closed: boolean;
}

export interface Restaurant {
  id: string;
  owner_id?: string;
  slug: string;
  name: string;
  description: string | null;
  cuisine: string;
  city: string;
  neighborhood: string | null;
  address: string | null;
  phone?: string | null;
  email?: string | null;
  website_url?: string | null;
  price_tier: PriceTier;
  rating_avg: number | null;
  review_count: number;
  cover_image_url: string | null;
  logo_url?: string | null;
  gallery_urls?: string[];
  status?: RestaurantStatus;
  is_accepting_reservations: boolean;
  default_booking_duration_minutes?: number;
  special_offer_label: string | null;
  timezone?: string;
  rejection_reason?: string | null;
  distance_km?: number | null;
  hotel_id?: string | null;
  brand_name?: string | null;
  branch_name?: string | null;
  restaurant_category?: string | null;
  state?: string | null;
  district?: string | null;
  pin_code?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  facilities?: string[] | null;
  is_verified?: boolean;
  is_featured?: boolean;
  source_type?: 'showcase' | 'admin' | 'owner' | string;
  data_source?: string | null;
  listing_type?: 'hotel' | 'restaurant' | string;
  publication_status?: 'draft' | 'published' | 'unpublished' | string;
  seating_capacity?: number;
  dining_options?: string[] | null;
  operating_hours_json?: Record<string, unknown> | null;
  menu_document_url?: string | null;
  google_place_id?: string | null;
  is_active?: boolean;
  last_verified_at?: string | null;
  created_at: string;
  operating_hours?: OperatingHours[];
}

export interface RegionalSpeciality {
  id: string;
  state: string;
  city: string;
  region_zone: string;
  speciality_name: string;
  cuisine_tag: string;
  category: string;
  description: string | null;
  dietary: DietaryType;
  is_featured: boolean;
}

export interface RestaurantTable {
  id: string;
  restaurant_id: string;
  table_number: string;
  label: string | null;
  section: string;
  capacity: number;
  min_party_size: number;
  status: TableStatus;
  is_active: boolean;
  qr_code?: QrCode | null;
  assigned_staff_id?: string | null;
  assigned_staff_name?: string | null;
}

export interface AvailableTableOption {
  table_id: string;
  table_number: string;
  label: string | null;
  section: string;
  capacity: number;
  min_party_size: number;
}

export interface MenuCategory {
  id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  description: string | null;
  price_cents: number;
  currency: string;
  image_url: string | null;
  dietary: DietaryType;
  allergens: string[];
  is_available: boolean;
  is_featured: boolean;
  is_archived?: boolean;
  preparation_time_mins?: number | null;
  popular_order_count?: number;
  sort_order: number;
}

export interface Reservation {
  id: string;
  booking_code: string;
  restaurant_id: string;
  table_id: string;
  customer_profile_id: string | null;
  guest_name: string;
  guest_email: string;
  guest_phone: string | null;
  party_size: number;
  reservation_date: string;
  start_time: string;
  duration_minutes: number;
  booking_slot?: string;
  status: ReservationStatus;
  special_requests: string | null;
  cancellation_reason: string | null;
  created_at: string;
  restaurant?: { id: string; name: string; city: string; address: string | null; cover_image_url: string | null } | null;
  table?: { id: string; table_number: string; label: string | null; section: string; capacity: number } | null;
}

export interface QrCode {
  id: string;
  restaurant_id: string;
  table_id: string;
  token: string;
  is_active: boolean;
  last_scanned_at: string | null;
}

export interface QrMenuPayload {
  restaurant: {
    id: string;
    slug: string;
    name: string;
    cuisine: string;
    description: string | null;
    address: string | null;
    city: string;
    logo_url: string | null;
    cover_image_url: string | null;
  };
  table: {
    id: string;
    table_number: string;
    label: string | null;
    section: string;
    capacity: number;
  };
  categories: Array<{
    id: string;
    name: string;
    description: string | null;
    sort_order: number;
  }>;
  items: Array<{
    id: string;
    category_id: string;
    name: string;
    description: string | null;
    price_cents: number;
    currency: string;
    image_url: string | null;
    dietary: DietaryType;
    allergens: string[];
    is_available: boolean;
    is_featured: boolean;
  }>;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string | null;
  item_name: string;
  unit_price_cents: number;
  quantity: number;
  line_total_cents: number;
  notes: string | null;
}

export interface Order {
  id: string;
  order_number: string;
  restaurant_id: string;
  table_id: string | null;
  assigned_staff_id: string | null;
  guest_name: string | null;
  status: OrderStatus;
  payment_status: PaymentStatus;
  subtotal_cents: number;
  tax_cents: number;
  total_cents: number;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  table?: { table_number: string; section: string } | null;
  items?: OrderItem[];
}

export interface ServiceRequest {
  id: string;
  restaurant_id: string;
  table_id: string;
  assigned_staff_id: string | null;
  request_type: ServiceRequestType;
  status: ServiceRequestStatus;
  notes: string | null;
  resolved_at: string | null;
  created_at: string;
  table?: { table_number: string; section: string } | null;
}

export interface StaffMember {
  id: string;
  restaurant_id: string;
  user_id: string;
  staff_role: StaffRoleType;
  permissions: Record<string, boolean>;
  is_active: boolean;
  created_at: string;
  profile?: { full_name: string; email: string; phone: string | null } | null;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  restaurant_id: string | null;
  type: NotificationType;
  title: string;
  message: string;
  metadata: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

export interface SpecialOffer {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  title: string;
  description: string;
  valid_until: string | null;
  cover_image_url: string | null;
}

export interface CustomerReview {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface CuisineCategory {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  imageUrl?: string;
}

export type QueryStatus = 'idle' | 'loading' | 'success' | 'unconfigured' | 'error';

export interface ServiceResult<T> {
  data: T;
  status: Exclude<QueryStatus, 'idle' | 'loading'>;
  error: string | null;
}

export interface DiscoveryFilters {
  query?: string;
  location?: string;
  cuisine?: string;
  minRating?: number;
  priceTier?: PriceTier;
  availableOnly?: boolean;
  openNow?: boolean;
  sort?: 'popular' | 'rating' | 'nearby' | 'newest' | 'offers';
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'error' | 'warning' | 'info';
}
