import { CULINARY_MEDIA, RESTAURANT_MEDIA } from '../config/media';
import type {
  CustomerReview,
  MenuCategory,
  MenuItem,
  OperatingHours,
  OrderStatus,
  ReservationStatus,
  Restaurant,
  ServiceRequestType,
  StaffRoleType,
} from '../types';

export type FloorTableShape = 'round' | 'square' | 'rectangular' | 'booth';
export type FloorTableStatus = 'available' | 'reserved' | 'occupied' | 'cleaning' | 'unavailable';
export type FloorTableCategory =
  | 'two_seater'
  | 'four_seater'
  | 'six_seater'
  | 'eight_seater'
  | 'family'
  | 'window_side'
  | 'private_dining'
  | 'outdoor';

export interface DemoFloorTable {
  id: string;
  tableNumber: string;
  name: string;
  section: 'AC Hall' | 'Rooftop' | 'Garden' | 'Courtyard';
  tableCategory: FloorTableCategory;
  shape: FloorTableShape;
  capacity: number;
  minPartySize: number;
  status: FloorTableStatus;
  /** Grid coordinates (in px on a 820x520 logical floor canvas) */
  x: number;
  y: number;
  assignedWaiter: string;
  seatingNotes: string;
  unavailableReason?: string;
  guestsSeated?: string[];
  currentBillInr?: number;
  qrToken: string;
}

export interface DemoKitchenOrder {
  id: string;
  orderNumber: string;
  tableNumber: string;
  section: string;
  guestName: string;
  stage: 'placed' | 'accepted' | 'preparing' | 'ready' | 'served';
  items: Array<{ name: string; qty: number; priceInr: number; dietary: 'veg' | 'non_veg' | 'vegan' }>;
  placedAgo: string;
  notes?: string;
}

export interface DemoBill {
  id: string;
  billNumber: string;
  tableNumber: string;
  guestName: string;
  itemsCount: number;
  subtotalInr: number;
  gstInr: number;
  totalInr: number;
  status: 'ready_to_bill' | 'open' | 'settled';
  updatedAt: string;
}

export interface DemoReservation {
  id: string;
  bookingCode: string;
  restaurantId: string;
  restaurantName: string;
  city: string;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  date: string;
  time: string;
  partySize: number;
  tableNumber: string;
  section: string;
  status: ReservationStatus;
  arrivalStatus?: 'expected' | 'checked_in' | 'seated' | 'completed' | 'no_show';
  specialRequests?: string;
  reservationType?:
    | 'hotel_restaurant'
    | 'independent'
    | 'private_dining'
    | 'group_dining'
    | 'special_occasion'
    | 'event';
  propertyId?: string;
  propertyName?: string;
  seatingPreference?: string;
  selectedSeatCodes?: string[];
  selectedSeatType?: string;
  occasion?: string;
  paymentOption?: 'pay_at_venue' | 'demo_upi' | 'demo_card' | 'demo_wallet';
  depositAmountInr?: number;
  tableArrangement?: string;
  historyLog?: Array<{ label: string; timestamp: string }>;
}

export interface DemoStaffMember {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: StaffRoleType;
  assignedTables: string[];
  shift: string;
  isActive: boolean;
}

export interface DemoServiceRequest {
  id: string;
  tableNumber: string;
  section: string;
  type: ServiceRequestType;
  status: 'open' | 'acknowledged' | 'resolved';
  assignedWaiter: string;
  createdAgo: string;
  note?: string;
}

export interface DemoActivityItem {
  id: string;
  actor: string;
  role: string;
  action: string;
  target: string;
  city: string;
  timestamp: string;
}

export function formatINR(amountInr: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amountInr);
}

const DEFAULT_HOURS = (restaurantId: string): OperatingHours[] =>
  [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    id: `${restaurantId}-h-${day}`,
    restaurant_id: restaurantId,
    day_of_week: day,
    open_time: '12:00:00',
    close_time: '23:30:00',
    is_closed: false,
  }));

export const DEMO_INDIAN_RESTAURANTS: Restaurant[] = [
  {
    id: 'demo-rest-surya-mahal',
    slug: 'surya-mahal-udaipur',
    name: 'Surya Mahal Lake Courtyard',
    description:
      'Candlelit Mewari royal dining overlooking calm lakeside arches. Slow-cooked Lal Maas, saffron dal baati churma, and artisanal copper-pot feasts served under starlit sandstone jharokhas.',
    cuisine: 'Rajasthani Royal',
    city: 'Udaipur',
    neighborhood: 'Lake Pichola Promenade',
    address: '14 Lal Ghat Heritage Lane, Udaipur, Rajasthan 313001',
    phone: '+91 294 242 8810',
    email: 'concierge@suryamahal.demo',
    price_tier: 4,
    rating_avg: 4.9,
    review_count: 342,
    cover_image_url: RESTAURANT_MEDIA.surya_mahal.src,
    gallery_urls: [
      RESTAURANT_MEDIA.surya_mahal.src,
      RESTAURANT_MEDIA.amber_terrace.src,
      RESTAURANT_MEDIA.zafraan_darbar.src,
    ],
    status: 'approved',
    is_accepting_reservations: true,
    default_booking_duration_minutes: 90,
    special_offer_label: 'Complimentary Kesar Thandai welcome',
    distance_km: 1.2,
    created_at: '2026-01-10T10:00:00Z',
    operating_hours: DEFAULT_HOURS('demo-rest-surya-mahal'),
  },
  {
    id: 'demo-rest-amber-terrace',
    slug: 'amber-terrace-jaipur',
    name: 'Amber Terrace & Haveli Grill',
    description:
      'Elevated twilight rooftop terrace overlooking Jaipur’s illuminated ramparts. Live charcoal sigri kebabs, heirloom millet rotis, and house-infused botanical coolers.',
    cuisine: 'North Indian & Tandoor',
    city: 'Jaipur',
    neighborhood: 'C-Scheme Rooftop',
    address: '88 Prithviraj Marg, C-Scheme, Jaipur, Rajasthan 302001',
    phone: '+91 141 237 4490',
    email: 'desk@amberterrace.demo',
    price_tier: 3,
    rating_avg: 4.8,
    review_count: 289,
    cover_image_url: RESTAURANT_MEDIA.amber_terrace.src,
    gallery_urls: [
      RESTAURANT_MEDIA.amber_terrace.src,
      RESTAURANT_MEDIA.surya_mahal.src,
      RESTAURANT_MEDIA.zafraan_darbar.src,
    ],
    status: 'approved',
    is_accepting_reservations: true,
    default_booking_duration_minutes: 90,
    special_offer_label: '15% off Chef’s Rooftop Tasting Menu',
    distance_km: 2.1,
    created_at: '2026-01-18T10:00:00Z',
    operating_hours: DEFAULT_HOURS('demo-rest-amber-terrace'),
  },
  {
    id: 'demo-rest-vagator-palms',
    slug: 'vagator-palms-goa',
    name: 'Vagator Palms Coastal Deck',
    description:
      'Open-air teakwood beachside pavilion serving Konkani recheado pomfret, prawn balchão, kokum spritzers, and wood-fired coastal small plates to the sound of Arabian Sea waves.',
    cuisine: 'Coastal Goan & Seafood',
    city: 'Goa',
    neighborhood: 'Vagator Cliffside',
    address: 'Plot 21 Ozran Beach Road, Vagator, North Goa 403509',
    phone: '+91 832 227 9120',
    email: 'hello@vagatorpalms.demo',
    price_tier: 3,
    rating_avg: 4.8,
    review_count: 418,
    cover_image_url: RESTAURANT_MEDIA.vagator_palms.src,
    gallery_urls: [
      RESTAURANT_MEDIA.vagator_palms.src,
      RESTAURANT_MEDIA.malabar_spice.src,
    ],
    status: 'approved',
    is_accepting_reservations: true,
    default_booking_duration_minutes: 90,
    special_offer_label: 'Sunset table priority for 4+ guests',
    distance_km: 0.8,
    created_at: '2026-02-01T10:00:00Z',
    operating_hours: DEFAULT_HOURS('demo-rest-vagator-palms'),
  },
  {
    id: 'demo-rest-dakshin-mandapam',
    slug: 'dakshin-mandapam-chennai',
    name: 'Dakshin Mandapam Thali Hall',
    description:
      'Teak-pillared Mylapore dining hall celebrating Chettinad, Travancore, and Thanjavur traditions on fresh banana leaves with hammered brass katoris and filter kaapi.',
    cuisine: 'South Indian Thali',
    city: 'Chennai',
    neighborhood: 'Mylapore Heritage Quarter',
    address: '42 Luz Church Road, Mylapore, Chennai, Tamil Nadu 600004',
    phone: '+91 44 2498 6611',
    email: 'host@dakshinmandapam.demo',
    price_tier: 2,
    rating_avg: 4.9,
    review_count: 512,
    cover_image_url: RESTAURANT_MEDIA.dakshin_mandapam.src,
    gallery_urls: [
      RESTAURANT_MEDIA.dakshin_mandapam.src,
      RESTAURANT_MEDIA.malabar_spice.src,
    ],
    status: 'approved',
    is_accepting_reservations: true,
    default_booking_duration_minutes: 75,
    special_offer_label: 'Weekend Royal Sadya Feast · ₹1,250',
    distance_km: 1.6,
    created_at: '2026-02-05T10:00:00Z',
    operating_hours: DEFAULT_HOURS('demo-rest-dakshin-mandapam'),
  },
  {
    id: 'demo-rest-zafraan-darbar',
    slug: 'zafraan-darbar-delhi',
    name: 'Zafraan Darbar',
    description:
      'Intimate candlelit Mughlai and Awadhi fine dining framed by backlit sandstone jali screens. Famous for 24-hour black dal, kakori seekh, and saffron-sealed dum biryani.',
    cuisine: 'Mughlai & Awadhi',
    city: 'Delhi',
    neighborhood: 'Khan Market Enclave',
    address: '19 Middle Lane, Khan Market, New Delhi 110003',
    phone: '+91 11 4175 3020',
    email: 'bookings@zafraandarbar.demo',
    price_tier: 4,
    rating_avg: 4.7,
    review_count: 264,
    cover_image_url: RESTAURANT_MEDIA.zafraan_darbar.src,
    gallery_urls: [
      RESTAURANT_MEDIA.zafraan_darbar.src,
      RESTAURANT_MEDIA.surya_mahal.src,
    ],
    status: 'approved',
    is_accepting_reservations: true,
    default_booking_duration_minutes: 90,
    special_offer_label: 'Complimentary Shahi Tukda with Dum Handi',
    distance_km: 3.0,
    created_at: '2026-02-12T10:00:00Z',
    operating_hours: DEFAULT_HOURS('demo-rest-zafraan-darbar'),
  },
  {
    id: 'demo-rest-marine-grand',
    slug: 'marine-grand-mumbai',
    name: 'Marine Grand Conservatory',
    description:
      'Contemporary luxury hotel dining room and botanical lounge in South Mumbai blending modern Indian tasting courses with heirloom regional produce.',
    cuisine: 'Modern Indian',
    city: 'Mumbai',
    neighborhood: 'Colaba Seafront',
    address: '7 Apollo Bunder Promenade, Colaba, Mumbai, Maharashtra 400001',
    phone: '+91 22 6632 5500',
    email: 'reservations@marinegrand.demo',
    price_tier: 4,
    rating_avg: 4.8,
    review_count: 376,
    cover_image_url: RESTAURANT_MEDIA.marine_grand.src,
    gallery_urls: [
      RESTAURANT_MEDIA.marine_grand.src,
      RESTAURANT_MEDIA.zafraan_darbar.src,
    ],
    status: 'approved',
    is_accepting_reservations: true,
    default_booking_duration_minutes: 90,
    special_offer_label: 'Chef’s 7-Course Degustation Pairing',
    distance_km: 1.9,
    created_at: '2026-02-19T10:00:00Z',
    operating_hours: DEFAULT_HOURS('demo-rest-marine-grand'),
  },
  {
    id: 'demo-rest-malabar-spice',
    slug: 'malabar-spice-kochi',
    name: 'Malabar Spice Wharf',
    description:
      'Waterfront Fort Kochi spice house grilling line-caught karimeen pollichathu, Tellicherry pepper crab, and appam stews over coconut husk embers.',
    cuisine: 'Kerala & Malabar',
    city: 'Kochi',
    neighborhood: 'Fort Kochi',
    address: '1/310 Princess Street, Fort Kochi, Kerala 682001',
    phone: '+91 484 221 7740',
    email: 'table@malabarwharf.demo',
    price_tier: 3,
    rating_avg: 4.7,
    review_count: 194,
    cover_image_url: RESTAURANT_MEDIA.malabar_spice.src,
    gallery_urls: [
      RESTAURANT_MEDIA.malabar_spice.src,
      RESTAURANT_MEDIA.vagator_palms.src,
    ],
    status: 'approved',
    is_accepting_reservations: true,
    default_booking_duration_minutes: 90,
    special_offer_label: null,
    distance_km: 2.5,
    created_at: '2026-02-22T10:00:00Z',
    operating_hours: DEFAULT_HOURS('demo-rest-malabar-spice'),
  },
  {
    id: 'demo-rest-deccan-nizam',
    slug: 'deccan-nizam-hyderabad',
    name: 'Deccan Nizam Courtyard',
    description:
      'Banjara Hills heritage kitchen famed for wood-fired Hyderabadi kacchi dum biryani, haleem, mirchi ka salan, and Irani saffron chai service.',
    cuisine: 'Hyderabadi Nizami',
    city: 'Hyderabad',
    neighborhood: 'Banjara Hills',
    address: 'Road No. 12, Banjara Hills, Hyderabad, Telangana 500034',
    phone: '+91 40 2335 8920',
    email: 'nizam@deccancourtyard.demo',
    price_tier: 3,
    rating_avg: 4.6,
    review_count: 231,
    cover_image_url: RESTAURANT_MEDIA.deccan_nizam.src,
    gallery_urls: [
      RESTAURANT_MEDIA.deccan_nizam.src,
      RESTAURANT_MEDIA.zafraan_darbar.src,
    ],
    status: 'pending',
    is_accepting_reservations: true,
    default_booking_duration_minutes: 90,
    special_offer_label: 'Royal Family Handi Feast · ₹2,400',
    distance_km: 3.4,
    created_at: '2026-03-01T10:00:00Z',
    operating_hours: DEFAULT_HOURS('demo-rest-deccan-nizam'),
  },
];

export const DEMO_FLOOR_TABLES: DemoFloorTable[] = [
  {
    id: 'tbl-1',
    tableNumber: 'T-01',
    name: 'Jharokha Window 1',
    section: 'AC Hall',
    tableCategory: 'window_side',
    shape: 'round',
    capacity: 2,
    minPartySize: 1,
    status: 'available',
    x: 42,
    y: 66,
    assignedWaiter: 'Rohan Nair',
    seatingNotes: 'Panoramic sandstone window with direct lake breeze and quiet ambience.',
    qrToken: 'demo-table-01',
  },
  {
    id: 'tbl-2',
    tableNumber: 'T-02',
    name: 'Brass Arch Table',
    section: 'AC Hall',
    tableCategory: 'four_seater',
    shape: 'square',
    capacity: 4,
    minPartySize: 2,
    status: 'occupied',
    x: 185,
    y: 66,
    assignedWaiter: 'Rohan Nair',
    seatingNotes: 'Center dining hall beneath hand-beaten brass pendant lanterns.',
    guestsSeated: ['AS', 'RM', 'PK', 'DN'],
    currentBillInr: 4850,
    qrToken: 'demo-table-02',
  },
  {
    id: 'tbl-3',
    tableNumber: 'T-03',
    name: 'Royal Velvet Booth',
    section: 'AC Hall',
    tableCategory: 'six_seater',
    shape: 'booth',
    capacity: 6,
    minPartySize: 3,
    status: 'reserved',
    x: 335,
    y: 68,
    assignedWaiter: 'Meera Joshi',
    seatingNotes: 'Curved upholstered banquette ideal for celebratory evenings.',
    qrToken: 'demo-table-03',
  },
  {
    id: 'tbl-9',
    tableNumber: 'T-04',
    name: 'Saffron Private Salon',
    section: 'AC Hall',
    tableCategory: 'private_dining',
    shape: 'rectangular',
    capacity: 6,
    minPartySize: 4,
    status: 'available',
    x: 515,
    y: 72,
    assignedWaiter: 'Meera Joshi',
    seatingNotes: 'Semi-private latticed alcove near the artisanal bar and wine cellar.',
    qrToken: 'demo-table-09',
  },
  {
    id: 'tbl-4',
    tableNumber: 'R-01',
    name: 'Lakeview Canopy',
    section: 'Rooftop',
    tableCategory: 'four_seater',
    shape: 'round',
    capacity: 4,
    minPartySize: 2,
    status: 'available',
    x: 52,
    y: 222,
    assignedWaiter: 'Arjun Verma',
    seatingNotes: 'Elevated terrace view overlooking Lake Pichola sunset reflections.',
    qrToken: 'demo-table-04',
  },
  {
    id: 'tbl-5',
    tableNumber: 'R-02',
    name: 'Amber Banquet Table',
    section: 'Rooftop',
    tableCategory: 'eight_seater',
    shape: 'rectangular',
    capacity: 8,
    minPartySize: 4,
    status: 'available',
    x: 235,
    y: 224,
    assignedWaiter: 'Arjun Verma',
    seatingNotes: 'Long teakwood family & group banquet table with dedicated captain service.',
    qrToken: 'demo-table-05',
  },
  {
    id: 'tbl-6',
    tableNumber: 'G-01',
    name: 'Frangipani Pavilion',
    section: 'Garden',
    tableCategory: 'outdoor',
    shape: 'round',
    capacity: 6,
    minPartySize: 2,
    status: 'cleaning',
    x: 495,
    y: 222,
    assignedWaiter: 'Meera Joshi',
    seatingNotes: 'Open-air stone pavilion framed by fragrant champa blossoms.',
    qrToken: 'demo-table-06',
  },
  {
    id: 'tbl-7',
    tableNumber: 'C-01',
    name: 'Fountain Courtyard',
    section: 'Courtyard',
    tableCategory: 'family',
    shape: 'square',
    capacity: 4,
    minPartySize: 2,
    status: 'occupied',
    x: 150,
    y: 348,
    assignedWaiter: 'Rohan Nair',
    seatingNotes: 'Beside the stepped marble water courtyard with soft acoustic sitar.',
    guestsSeated: ['VK', 'SN', 'AD'],
    currentBillInr: 3290,
    qrToken: 'demo-table-07',
  },
  {
    id: 'tbl-8',
    tableNumber: 'C-02',
    name: 'Lantern Alcove',
    section: 'Courtyard',
    tableCategory: 'two_seater',
    shape: 'booth',
    capacity: 4,
    minPartySize: 2,
    status: 'reserved',
    x: 315,
    y: 350,
    assignedWaiter: 'Meera Joshi',
    seatingNotes: 'Candlelit courtyard corner popular for anniversaries and quiet dinners.',
    qrToken: 'demo-table-08',
  },
  {
    id: 'tbl-10',
    tableNumber: 'G-02',
    name: 'Terrace Pergola',
    section: 'Garden',
    tableCategory: 'outdoor',
    shape: 'round',
    capacity: 2,
    minPartySize: 1,
    status: 'unavailable',
    x: 520,
    y: 350,
    assignedWaiter: 'Arjun Verma',
    seatingNotes: 'Intimate pergola table overlooking the herb garden.',
    unavailableReason: 'Temporarily held for private tasting setup',
    qrToken: 'demo-table-10',
  },
];

export const DEMO_MENU_CATEGORIES: MenuCategory[] = [
  { id: 'cat-starters', restaurant_id: 'demo-rest-surya-mahal', name: 'Tandoor & Small Plates', description: 'Charcoal-roasted kebabs and heritage starters', sort_order: 1, is_active: true },
  { id: 'cat-mains', restaurant_id: 'demo-rest-surya-mahal', name: 'Royal Handis & Curries', description: 'Slow-simmered signature mains', sort_order: 2, is_active: true },
  { id: 'cat-biryani', restaurant_id: 'demo-rest-surya-mahal', name: 'Dum Biryani & Breads', description: 'Saffron-sealed rice & heirloom rotis', sort_order: 3, is_active: true },
  { id: 'cat-desserts', restaurant_id: 'demo-rest-surya-mahal', name: 'Mithai & Coolers', description: 'Artisanal desserts & botanical drinks', sort_order: 4, is_active: true },
];

export const DEMO_MENU_ITEMS: MenuItem[] = [
  {
    id: 'dish-1',
    restaurant_id: 'demo-rest-surya-mahal',
    category_id: 'cat-starters',
    name: 'Smoked Paneer Angara Tikka',
    description: 'Cottage cheese marinated in Mathania chilli, hung curd & roasted carom seeds.',
    price_cents: 54000, // ₹540 (paise)
    currency: 'INR',
    image_url: CULINARY_MEDIA.gourmet_tasting_plate.src,
    dietary: 'veg',
    allergens: ['Dairy'],
    is_available: true,
    is_featured: true,
    sort_order: 1,
  },
  {
    id: 'dish-2',
    restaurant_id: 'demo-rest-surya-mahal',
    category_id: 'cat-starters',
    name: 'Galouti Lamb Kebabs on Ulte Tawe Paratha',
    description: 'Melt-in-mouth Lucknowi minced lamb infused with rosewater and roasted clove.',
    price_cents: 76000,
    currency: 'INR',
    image_url: RESTAURANT_MEDIA.malabar_spice.src,
    dietary: 'non_veg',
    allergens: ['Gluten'],
    is_available: true,
    is_featured: true,
    sort_order: 2,
  },
  {
    id: 'dish-3',
    restaurant_id: 'demo-rest-surya-mahal',
    category_id: 'cat-mains',
    name: '24-Hour Copper Handi Dal Makhani',
    description: 'Slow-simmered whole urad lentils finished with churned white butter and fenugreek.',
    price_cents: 62000,
    currency: 'INR',
    image_url: RESTAURANT_MEDIA.dakshin_mandapam.src,
    dietary: 'veg',
    allergens: ['Dairy'],
    is_available: true,
    is_featured: true,
    sort_order: 3,
  },
  {
    id: 'dish-4',
    restaurant_id: 'demo-rest-surya-mahal',
    category_id: 'cat-mains',
    name: 'Mewari Lal Maas',
    description: 'Heirloom Rajasthani slow-braised lamb curry in smoky red Mathania chillies.',
    price_cents: 89000,
    currency: 'INR',
    image_url: RESTAURANT_MEDIA.zafraan_darbar.src,
    dietary: 'non_veg',
    allergens: [],
    is_available: true,
    is_featured: true,
    sort_order: 4,
  },
  {
    id: 'dish-5',
    restaurant_id: 'demo-rest-surya-mahal',
    category_id: 'cat-mains',
    name: 'Malabar Coconut Prawn Moilee',
    description: 'Tiger prawns poached gently in first-press coconut milk, curry leaves and kokum.',
    price_cents: 84000,
    currency: 'INR',
    image_url: CULINARY_MEDIA.japanese_omakase.src,
    dietary: 'non_veg',
    allergens: ['Shellfish'],
    is_available: true,
    is_featured: false,
    sort_order: 5,
  },
  {
    id: 'dish-6',
    restaurant_id: 'demo-rest-surya-mahal',
    category_id: 'cat-biryani',
    name: 'Nizami Subz Zafrani Dum Biryani',
    description: 'Aged basmati sealed under pastry crust with saffron threads, mint and caramelized onions.',
    price_cents: 68000,
    currency: 'INR',
    image_url: CULINARY_MEDIA.italian_trattoria.src,
    dietary: 'vegan',
    allergens: ['Nuts'],
    is_available: true,
    is_featured: true,
    sort_order: 6,
  },
  {
    id: 'dish-7',
    restaurant_id: 'demo-rest-surya-mahal',
    category_id: 'cat-desserts',
    name: 'Kesar Pistachio Rasmalai',
    description: 'Chilled saffron-infused milk medallions garnished with roasted Iranian pistachios.',
    price_cents: 38000,
    currency: 'INR',
    image_url: RESTAURANT_MEDIA.deccan_nizam.src,
    dietary: 'veg',
    allergens: ['Dairy', 'Nuts'],
    is_available: true,
    is_featured: false,
    sort_order: 7,
  },
  {
    id: 'dish-8',
    restaurant_id: 'demo-rest-surya-mahal',
    category_id: 'cat-desserts',
    name: 'Kokum & Rose Botanical Spritz',
    description: 'Chilled Konkan kokum reduction, sparkling water, black salt and rose petals.',
    price_cents: 26000,
    currency: 'INR',
    image_url: CULINARY_MEDIA.artisan_dessert_cocktail.src,
    dietary: 'vegan',
    allergens: [],
    is_available: true,
    is_featured: false,
    sort_order: 8,
  },
];

export const DEMO_KITCHEN_ORDERS: DemoKitchenOrder[] = [
  {
    id: 'ord-101',
    orderNumber: 'ORD-4021',
    tableNumber: 'T-02',
    section: 'AC Hall',
    guestName: 'Aarav Singhania',
    stage: 'placed',
    items: [
      { name: 'Smoked Paneer Angara Tikka', qty: 2, priceInr: 540, dietary: 'veg' },
      { name: 'Kokum & Rose Botanical Spritz', qty: 2, priceInr: 260, dietary: 'vegan' },
    ],
    placedAgo: '2m ago',
    notes: 'Medium spice on tikka please',
  },
  {
    id: 'ord-102',
    orderNumber: 'ORD-4020',
    tableNumber: 'C-01',
    section: 'Courtyard',
    guestName: 'Siddharth Nair',
    stage: 'accepted',
    items: [
      { name: 'Mewari Lal Maas', qty: 1, priceInr: 890, dietary: 'non_veg' },
      { name: '24-Hour Copper Handi Dal Makhani', qty: 1, priceInr: 620, dietary: 'veg' },
    ],
    placedAgo: '7m ago',
  },
  {
    id: 'ord-103',
    orderNumber: 'ORD-4019',
    tableNumber: 'R-01',
    section: 'Rooftop',
    guestName: 'Priya Menon',
    stage: 'preparing',
    items: [
      { name: 'Nizami Subz Zafrani Dum Biryani', qty: 2, priceInr: 680, dietary: 'vegan' },
      { name: 'Galouti Lamb Kebabs', qty: 1, priceInr: 760, dietary: 'non_veg' },
    ],
    placedAgo: '14m ago',
  },
  {
    id: 'ord-104',
    orderNumber: 'ORD-4018',
    tableNumber: 'T-03',
    section: 'AC Hall',
    guestName: 'Devika Kapoor',
    stage: 'ready',
    items: [
      { name: 'Kesar Pistachio Rasmalai', qty: 3, priceInr: 380, dietary: 'veg' },
    ],
    placedAgo: '19m ago',
  },
];

export const DEMO_BILLS: DemoBill[] = [
  {
    id: 'bill-1',
    billNumber: 'INV-8812',
    tableNumber: 'T-02',
    guestName: 'Aarav Singhania',
    itemsCount: 6,
    subtotalInr: 4619,
    gstInr: 231,
    totalInr: 4850,
    status: 'ready_to_bill',
    updatedAt: 'Just now',
  },
  {
    id: 'bill-2',
    billNumber: 'INV-8811',
    tableNumber: 'C-01',
    guestName: 'Siddharth Nair',
    itemsCount: 4,
    subtotalInr: 3133,
    gstInr: 157,
    totalInr: 3290,
    status: 'open',
    updatedAt: '12m ago',
  },
  {
    id: 'bill-3',
    billNumber: 'INV-8809',
    tableNumber: 'R-02',
    guestName: 'Nikhil Rao',
    itemsCount: 8,
    subtotalInr: 6840,
    gstInr: 342,
    totalInr: 7182,
    status: 'settled',
    updatedAt: '48m ago',
  },
];

export const DEMO_RESERVATIONS: DemoReservation[] = [
  {
    id: 'res-1',
    bookingCode: 'RST-849201',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    city: 'Udaipur',
    guestName: 'Ananya Sharma',
    guestPhone: '+91 98201 44120',
    guestEmail: 'ananya.sharma@restora.demo',
    date: '2026-12-12',
    time: '19:30',
    partySize: 4,
    tableNumber: 'R-01',
    section: 'Rooftop',
    status: 'confirmed',
    specialRequests: 'Anniversary candlelit setup near the lakeside railing',
    reservationType: 'hotel_restaurant',
    propertyId: 'hotel-surya-grand-palace',
    propertyName: 'Surya Grand Heritage Palace',
    seatingPreference: 'Rooftop Seating',
    selectedSeatCodes: ['T01-A', 'T01-B'],
    selectedSeatType: 'Window Seat',
    occasion: 'Romantic Anniversary',
    paymentOption: 'pay_at_venue',
    depositAmountInr: 0,
  },
  {
    id: 'res-2',
    bookingCode: 'RST-772419',
    restaurantId: 'demo-rest-amber-terrace',
    restaurantName: 'Amber Terrace & Haveli Grill',
    city: 'Jaipur',
    guestName: 'Rajeshwari Rathore',
    guestPhone: '+91 98290 12340',
    guestEmail: 'rajeshwari@jaipur.demo',
    date: '2026-12-10',
    time: '20:00',
    partySize: 6,
    tableNumber: 'T-03',
    section: 'AC Hall',
    status: 'pending',
    specialRequests: 'Jain thali options for 2 guests',
  },
  {
    id: 'res-3',
    bookingCode: 'RST-661042',
    restaurantId: 'demo-rest-dakshin-mandapam',
    restaurantName: 'Dakshin Mandapam Thali Hall',
    city: 'Chennai',
    guestName: 'Karthik Subramanian',
    guestPhone: '+91 98400 77812',
    guestEmail: 'karthik@chennai.demo',
    date: '2026-12-10',
    time: '13:00',
    partySize: 4,
    tableNumber: 'C-02',
    section: 'Courtyard',
    status: 'completed',
  },
  {
    id: 'res-4',
    bookingCode: 'RST-554098',
    restaurantId: 'demo-rest-vagator-palms',
    restaurantName: 'Vagator Palms Coastal Deck',
    city: 'Goa',
    guestName: 'Neha Deshmukh',
    guestPhone: '+91 98221 66400',
    guestEmail: 'neha@goa.demo',
    date: '2026-12-11',
    time: '18:30',
    partySize: 2,
    tableNumber: 'T-01',
    section: 'AC Hall',
    status: 'no_show',
  },
  {
    id: 'res-5',
    bookingCode: 'RST-912045',
    restaurantId: 'demo-rest-surya-mahal',
    restaurantName: 'Surya Mahal Lake Courtyard',
    city: 'Udaipur',
    guestName: 'Ananya Sharma',
    guestPhone: '+91 98201 44120',
    guestEmail: 'ananya.sharma@restora.demo',
    date: '2026-12-06',
    time: '20:00',
    partySize: 2,
    tableNumber: 'A-02',
    section: 'AC Hall',
    status: 'completed',
    specialRequests: 'Completed lakeside tasting dinner',
  },
  {
    id: 'res-6',
    bookingCode: 'RST-440218',
    restaurantId: 'demo-rest-colaba-brass',
    restaurantName: 'Marine Grand Conservatory',
    city: 'Mumbai',
    guestName: 'Ananya Sharma',
    guestPhone: '+91 98201 44120',
    guestEmail: 'ananya.sharma@restora.demo',
    date: '2026-12-09',
    time: '20:30',
    partySize: 2,
    tableNumber: 'A-04',
    section: 'AC Hall',
    status: 'cancelled',
    reservationType: 'hotel_restaurant',
    propertyId: 'hotel-mumbai-bay-grand',
    propertyName: 'The Marine Bay Grand',
    seatingPreference: 'Window Seating',
    occasion: 'Business Meeting',
    paymentOption: 'pay_at_venue',
    depositAmountInr: 0,
    specialRequests: 'Rescheduled due to flight delay',
  },
];

export const DEMO_STAFF: DemoStaffMember[] = [
  {
    id: 'st-1',
    fullName: 'Rohan Nair',
    email: 'rohan.nair@suryamahal.demo',
    phone: '+91 98451 61209',
    role: 'waiter',
    assignedTables: ['T-01', 'T-02', 'C-01'],
    shift: 'Evening (17:00 – 23:30)',
    isActive: true,
  },
  {
    id: 'st-2',
    fullName: 'Meera Joshi',
    email: 'meera.joshi@suryamahal.demo',
    phone: '+91 98290 55102',
    role: 'host',
    assignedTables: ['T-03', 'G-01', 'C-02'],
    shift: 'Evening (17:00 – 23:30)',
    isActive: true,
  },
  {
    id: 'st-3',
    fullName: 'Arjun Verma',
    email: 'arjun.verma@suryamahal.demo',
    phone: '+91 98110 89412',
    role: 'waiter',
    assignedTables: ['R-01', 'R-02'],
    shift: 'Dinner (18:00 – 23:30)',
    isActive: true,
  },
  {
    id: 'st-4',
    fullName: 'Chef Harpreet Gill',
    email: 'harpreet.gill@suryamahal.demo',
    phone: '+91 98711 44098',
    role: 'kitchen',
    assignedTables: [],
    shift: 'All Day (11:00 – 23:00)',
    isActive: true,
  },
];

export const DEMO_SERVICE_REQUESTS: DemoServiceRequest[] = [
  {
    id: 'sr-1',
    tableNumber: 'T-02',
    section: 'AC Hall',
    type: 'request_water',
    status: 'open',
    assignedWaiter: 'Rohan Nair',
    createdAgo: '1m ago',
    note: 'Two warm copper carafes please',
  },
  {
    id: 'sr-2',
    tableNumber: 'C-01',
    section: 'Courtyard',
    type: 'request_bill',
    status: 'acknowledged',
    assignedWaiter: 'Rohan Nair',
    createdAgo: '4m ago',
  },
  {
    id: 'sr-3',
    tableNumber: 'R-01',
    section: 'Rooftop',
    type: 'call_waiter',
    status: 'open',
    assignedWaiter: 'Arjun Verma',
    createdAgo: '6m ago',
    note: 'Wine & mocktail pairing question',
  },
  {
    id: 'sr-4',
    tableNumber: 'T-03',
    section: 'AC Hall',
    type: 'request_assistance',
    status: 'resolved',
    assignedWaiter: 'Meera Joshi',
    createdAgo: '24m ago',
    note: 'Extra high chair requested',
  },
];

export const DEMO_REVIEWS: CustomerReview[] = [
  {
    id: 'rev-1',
    restaurant_id: 'demo-rest-surya-mahal',
    restaurant_name: 'Surya Mahal Lake Courtyard',
    author_name: 'Arundhati Deshpande',
    rating: 5,
    comment:
      'Picking our exact lakeside canopy table on the interactive floor map made our anniversary effortless. The Lal Maas and saffron thandai were unforgettable.',
    created_at: '2026-12-02T19:00:00Z',
  },
  {
    id: 'rev-2',
    restaurant_id: 'demo-rest-dakshin-mandapam',
    restaurant_name: 'Dakshin Mandapam Thali Hall',
    author_name: 'Prashanth Venkat',
    rating: 5,
    comment:
      'Zero wait at the door with our booking code, and ordering extra filter kaapi right from the table QR menu was instant.',
    created_at: '2026-12-04T13:30:00Z',
  },
  {
    id: 'rev-3',
    restaurant_id: 'demo-rest-vagator-palms',
    restaurant_name: 'Vagator Palms Coastal Deck',
    author_name: 'Simranjeet Kaur',
    rating: 5,
    comment:
      'Watching the Goa sunset from table R-01 while our konkan pomfret arrived piping hot—easily the smoothest dining reservation experience in India.',
    created_at: '2026-12-06T18:45:00Z',
  },
];

export const DEMO_ADMIN_ACTIVITY: DemoActivityItem[] = [
  {
    id: 'act-1',
    actor: 'Vikramaditya Mehta',
    role: 'Owner',
    action: 'Updated 3D floor layout & rotated QR tokens',
    target: 'Surya Mahal Lake Courtyard',
    city: 'Udaipur',
    timestamp: '3 mins ago',
  },
  {
    id: 'act-2',
    actor: 'Nizam Hospitality Group',
    role: 'Applicant',
    action: 'Submitted new restaurant for approval',
    target: 'Deccan Nizam Courtyard',
    city: 'Hyderabad',
    timestamp: '18 mins ago',
  },
  {
    id: 'act-3',
    actor: 'Ananya Sharma',
    role: 'Customer',
    action: 'Reserved Table R-01 (4 guests · RST-849201)',
    target: 'Surya Mahal Lake Courtyard',
    city: 'Udaipur',
    timestamp: '42 mins ago',
  },
  {
    id: 'act-4',
    actor: 'Rohan Nair',
    role: 'Staff',
    action: 'Resolved guest bill request on Table C-01',
    target: 'Surya Mahal Lake Courtyard',
    city: 'Udaipur',
    timestamp: '1 hr ago',
  },
];

export const INDIAN_CUISINE_MARQUEE = [
  'Rajasthani Royal',
  'South Indian Banana-Leaf Thali',
  'Mughlai & Awadhi Dum',
  'Goan Coastal Seafood',
  'Malabar Spice Grill',
  'Hyderabadi Nizami Biryani',
  'Chettinad Heritage',
  'Modern Indian Tasting',
  'Artisanal Filter Kaapi & Chai',
  'Punjabi Charcoal Tandoor',
];

export const DEMO_OWNER_CHART_DATA = [
  { day: 'Mon', reservations: 18, guests: 56, orders: 29, revenueInr: 42500 },
  { day: 'Tue', reservations: 22, guests: 68, orders: 34, revenueInr: 51200 },
  { day: 'Wed', reservations: 26, guests: 82, orders: 41, revenueInr: 61800 },
  { day: 'Thu', reservations: 31, guests: 98, orders: 49, revenueInr: 74900 },
  { day: 'Fri', reservations: 44, guests: 146, orders: 68, revenueInr: 108400 },
  { day: 'Sat', reservations: 52, guests: 178, orders: 81, revenueInr: 132600 },
  { day: 'Sun', reservations: 47, guests: 162, orders: 74, revenueInr: 119300 },
];

export const ORDER_STAGE_ORDER: DemoKitchenOrder['stage'][] = [
  'placed',
  'accepted',
  'preparing',
  'ready',
];

export const ORDER_STATUS_TO_LABEL: Record<OrderStatus, string> = {
  pending: 'Placed',
  confirmed: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready',
  served: 'Served',
  cancelled: 'Cancelled',
};
