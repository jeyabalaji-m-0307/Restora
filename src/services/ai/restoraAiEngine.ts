import type { DemoFloorTable } from '../../data/indianDemoData';
import { LUXURY_HOTELS, type LuxuryHotelRecord } from '../../data/luxuryHotelsData';
import { TABLE_CATEGORY_LABELS } from '../../lib/tableGeometry';
import { TRACKED_ORDER_STEPS } from '../../types/order';
import type { MenuItem, Restaurant } from '../../types';
import type {
  AiBookingSummary,
  AiFoodRecommendation,
  AiHotelRecommendation,
  AiOrderSummary,
  AiRestaurantRecommendation,
  RestoraAiContextData,
  RestoraAiIntent,
  RestoraAiMessage,
  RestoraAiService,
} from './restoraAiTypes';

function formatPriceTierLabel(priceTier: number): string {
  switch (priceTier) {
    case 1:
      return '₹ · Casual (Under ₹1,200 for two)';
    case 2:
      return '₹₹ · Smart Casual (₹1,200 – ₹2,200 for two)';
    case 3:
      return '₹₹₹ · Fine Dining (₹2,200 – ₹3,800 for two)';
    default:
      return '₹₹₹₹ · Luxury Tasting (₹3,800+ for two)';
  }
}

type BookingTimeMode = 'lunch_business' | 'sunset_rooftop' | 'dinner' | 'celebration';

function getSuggestedBookingTimes(tables: DemoFloorTable[], mode: BookingTimeMode): string[] {
  const openCount = tables.filter((t) => t.status === 'available').length;
  if (openCount === 0) {
    return mode === 'lunch_business'
      ? ['1:30 PM', '8:30 PM']
      : ['8:45 PM', '9:15 PM'];
  }
  switch (mode) {
    case 'lunch_business':
      return ['12:30 PM', '1:30 PM', '7:00 PM'];
    case 'sunset_rooftop':
      return ['6:15 PM', '7:00 PM', '8:00 PM'];
    case 'celebration':
      return ['7:15 PM', '8:00 PM', '8:45 PM'];
    default:
      return ['7:00 PM', '7:45 PM', '8:30 PM'];
  }
}

function scoreRestaurantWithTaste(
  r: Restaurant,
  context: RestoraAiContextData
): { score: number; tasteNote?: string } {
  const tp = context.tasteProfile;
  const favCuisines = tp?.favoriteCuisines ?? context.tasteCuisines ?? [];
  const ambience = (tp?.ambience ?? context.tasteAmbience ?? '').toLowerCase();
  const preferredDestinations = tp?.preferredDestinations ?? [];
  const seatingPref = tp?.seatingPreference ?? 'any';

  let score = Number(r.rating_avg ?? 4.6) * 10;
  const reasons: string[] = [];
  const hay = `${r.name} ${r.cuisine} ${r.city} ${r.neighborhood ?? ''} ${r.description}`.toLowerCase();

  const matchedCuisine = favCuisines.find((c) => {
    const token = c.toLowerCase().split(' ')[0];
    return hay.includes(c.toLowerCase()) || (token.length > 3 && hay.includes(token));
  });
  if (matchedCuisine) {
    score += 16;
    reasons.push(`matches your ${matchedCuisine} preference`);
  }

  const matchedCity = preferredDestinations.find((city) => r.city.toLowerCase() === city.toLowerCase());
  if (matchedCity) {
    score += 14;
    reasons.push(`located in your preferred destination (${matchedCity})`);
  }

  if (tp && r.price_tier <= tp.maxPriceTier) {
    score += 6;
  }

  if (seatingPref === 'outdoor' && /(terrace|courtyard|oceanfront|garden|palm|lake|rooftop)/i.test(hay)) {
    score += 10;
    reasons.push('offers outdoor terrace or waterfront seating');
  } else if (seatingPref === 'indoor' && /(conservatory|salon|dining|royal|heritage|mandapam)/i.test(hay)) {
    score += 8;
    reasons.push('offers refined indoor dining');
  }

  if (ambience && /(candle|courtyard|heritage|coastal|sunset|quiet|executive)/i.test(ambience)) {
    const ambWord = ambience.split(/[\s&]+/).find((w) => w.length > 4 && hay.includes(w));
    if (ambWord) {
      score += 8;
      reasons.push(`suits a ${ambWord} atmosphere`);
    }
  }

  return {
    score,
    tasteNote: reasons.length > 0 ? reasons.slice(0, 2).join(' and ') : undefined,
  };
}

function toRestaurantCard(
  r: Restaurant,
  options?: { explanation?: string; suggestedTimes?: string[] }
): AiRestaurantRecommendation {
  return {
    id: r.id,
    name: r.name,
    cuisine: r.cuisine,
    city: r.city,
    neighborhood: r.neighborhood ?? undefined,
    rating: Number(r.rating_avg ?? 4.7),
    priceTier: r.price_tier,
    priceRangeLabel: formatPriceTierLabel(r.price_tier),
    imageUrl: r.cover_image_url ?? r.gallery_urls?.[0] ?? '',
    specialOffer: r.special_offer_label ?? undefined,
    explanation: options?.explanation,
    suggestedTimes: options?.suggestedTimes,
  };
}

function toHotelCard(
  hotel: LuxuryHotelRecord,
  restaurants: Restaurant[],
  explanation: string,
  suggestedTimes?: string[]
): AiHotelRecommendation {
  const linked = hotel.featuredRestaurantIds
    .map((id) => restaurants.find((r) => r.id === id))
    .filter((r): r is Restaurant => Boolean(r));

  return {
    id: hotel.id,
    name: hotel.name,
    propertyCategory: hotel.propertyCategory,
    city: hotel.city,
    region: hotel.region,
    rating: hotel.guestScore,
    startingPriceInr: hotel.startingPriceInr,
    imageUrl: hotel.heroImage,
    explanation,
    associatedRestaurantNames: linked.map((r) => r.name),
    primaryRestaurantId: hotel.featuredRestaurantIds[0],
    suggestedTimes,
  };
}

function toFoodCard(item: MenuItem): AiFoodRecommendation {
  return {
    id: item.id,
    name: item.name,
    description: item.description ?? '',
    priceInr: Math.round(item.price_cents / 100),
    dietary: item.dietary,
    imageUrl: item.image_url ?? undefined,
    isFeatured: item.is_featured,
    allergens: item.allergens ?? [],
  };
}

export function detectRestoraAiIntent(rawQuery: string): RestoraAiIntent {
  const q = rawQuery.trim().toLowerCase();

  if (
    q.includes('track') ||
    q.includes('my order') ||
    q.includes('order status') ||
    q.includes('kot') ||
    q.includes('kitchen')
  ) {
    return 'order_tracking';
  }

  if (
    q.includes('virtual dining') ||
    q.includes('3d') ||
    q.includes('walkthrough') ||
    q.includes('vr ') ||
    q.includes('immersive vr') ||
    q.includes('select a seat') ||
    q.includes('exact seat')
  ) {
    return 'virtual_dining';
  }

  if (
    q.includes('navigate') ||
    q.includes('where is') ||
    q.includes('where can i find') ||
    q.includes('how do i get to') ||
    q.includes('take me to') ||
    q.includes('help me explore restora') ||
    q.includes('my favorites') ||
    q.includes('my profile')
  ) {
    return 'navigation_help';
  }

  if (
    q.includes('anniversary') ||
    q.includes('executive dinner') ||
    q.includes('client dinner') ||
    q.includes('business meeting') ||
    q.includes('business lunch') ||
    q.includes('business dinner') ||
    q.includes('plan an evening') ||
    q.includes('plan a celebration') ||
    q.includes('occasion planner') ||
    q.includes('birthday dinner') ||
    q.includes('birthday')
  ) {
    return 'occasion_planning';
  }

  if (
    q.includes('luxury hotel') ||
    q.includes('oceanfront hotel') ||
    q.includes('five-star') ||
    q.includes('palace hotel') ||
    q.includes('hotels') ||
    q.includes('resort')
  ) {
    return 'luxury_hotels';
  }

  if (
    q.includes('my booking') ||
    q.includes('my reservation') ||
    q.includes('upcoming booking') ||
    q.includes('booking code')
  ) {
    return 'booking_assistance';
  }

  if (
    q.includes('available table') ||
    q.includes('open table') ||
    q.includes('floor plan') ||
    q.includes('window table') ||
    q.includes('private dining') ||
    q.includes('outdoor table')
  ) {
    return 'table_availability';
  }

  if (
    q.includes('group dining') ||
    q.includes('group plan') ||
    q.includes('split bill') ||
    q.includes('8 guests') ||
    q.includes('10 guests') ||
    q.includes('party of')
  ) {
    return 'group_dining';
  }

  if (
    q.includes('offer') ||
    q.includes('discount') ||
    q.includes('reward') ||
    q.includes('promo') ||
    q.includes('gift card') ||
    q.includes('loyalty')
  ) {
    return 'offers_rewards';
  }

  if (
    q.includes('reserve') ||
    q.includes('book a table') ||
    q.includes('how to book') ||
    q.includes('reservation')
  ) {
    return 'reservation_help';
  }

  if (
    (q.includes('vegetarian') || q.includes('veg')) &&
    (q.includes('restaurant') || q.includes('dining') || q.includes('place'))
  ) {
    return 'restaurant_discovery';
  }

  if (
    q.includes('under 1000') ||
    q.includes('under ₹1,000') ||
    q.includes('under ₹1000') ||
    q.includes('family dining') ||
    q.includes('family restaurant') ||
    q.includes('rooftop') ||
    q.includes('terrace') ||
    q.includes('luxury restaurant') ||
    q.includes('fine dining')
  ) {
    return 'restaurant_discovery';
  }

  if (
    q.includes('popular dish') ||
    q.includes('what to eat') ||
    q.includes('dish') ||
    q.includes('food') ||
    q.includes('vegan') ||
    q.includes('vegetarian') ||
    q.includes('veg') ||
    q.includes('biryani') ||
    q.includes('dessert') ||
    q.includes('drink') ||
    q.includes('spicy') ||
    q.includes('starter')
  ) {
    return 'food_recommendation';
  }

  if (
    q.includes('menu') ||
    q.includes('price') ||
    q.includes('allergen') ||
    q.includes('course') ||
    q.includes('explain')
  ) {
    return 'menu_assistance';
  }

  if (
    q.includes('restaurant') ||
    q.includes('near me') ||
    q.includes('for two') ||
    q.includes('budget') ||
    q.includes('italian') ||
    q.includes('south indian') ||
    q.includes('rajasthani') ||
    q.includes('goan') ||
    q.includes('coastal') ||
    q.includes('mumbai') ||
    q.includes('jaipur') ||
    q.includes('udaipur') ||
    q.includes('delhi') ||
    q.includes('chennai') ||
    q.includes('kochi') ||
    q.includes('bengaluru') ||
    q.includes('hyderabad') ||
    q.includes('goa') ||
    q.includes('romantic') ||
    q.includes('family') ||
    q.includes('dinner') ||
    q.includes('dining')
  ) {
    return 'restaurant_discovery';
  }

  return 'fallback';
}

export function generateRestoraAiResponse(
  query: string,
  context: RestoraAiContextData,
  nowIso: string = new Date().toISOString()
): RestoraAiMessage {
  const q = query.trim().toLowerCase();
  const intent = detectRestoraAiIntent(query);
  const id = `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const catalogHotels = context.hotels && context.hotels.length > 0 ? context.hotels : LUXURY_HOTELS;
  const cityFilter =
    context.selectedLocation && context.selectedLocation !== 'All Cities'
      ? context.selectedLocation
      : null;

  // 1. Live Order Tracking (Current customer's own orders only)
  if (intent === 'order_tracking') {
    const activeOrders = context.customerOrders.slice(0, 3);
    if (activeOrders.length === 0) {
      return {
        id,
        role: 'assistant',
        intent,
        timestamp: nowIso,
        text: 'You do not have any active food orders in this preview session yet. Once you confirm a reservation or open a table QR menu, you can follow every kitchen stage right here.',
        quickFollowUps: ['Find available tables.', 'Show popular dishes.'],
      };
    }

    const summaries: AiOrderSummary[] = activeOrders.map((o) => {
      const stepMeta = TRACKED_ORDER_STEPS.find((s) => s.status === o.status);
      return {
        orderNumber: o.orderNumber,
        kotNumber: o.kotNumber,
        restaurantName: o.restaurantName,
        tableNumber: o.tableNumber,
        statusLabel: stepMeta?.label ?? o.status,
        reservationId: o.reservationId,
        itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
        totalInr: o.totalInr,
        latestMessage: o.latestNotificationMessage,
      };
    });

    return {
      id,
      role: 'assistant',
      intent,
      timestamp: nowIso,
      text: `Here is the simulated live status of your ${summaries.length === 1 ? 'current order' : `${summaries.length} recent orders`}. Updates stay synchronized with the staff and kitchen display.`,
      orders: summaries,
      quickFollowUps: ['Show my upcoming bookings.', 'Explain the restaurant menu.'],
    };
  }

  // 1a. Navigation Help across RESTORA
  if (intent === 'navigation_help') {
    return {
      id,
      role: 'assistant',
      intent,
      timestamp: nowIso,
      text: 'Here is how to navigate RESTORA quickly: use Explore for luxury hotels, nearby destinations, and your Customer Taste Profile; Restaurants to browse all dining rooms; Reservations and My Bookings for table bookings and order tracking; Offers for curated privileges; and Profile on the top right for loyalty rewards and preferences.',
      actionLinks: [
        { label: 'Open Explore Hub', to: '/explore' },
        { label: 'Browse Restaurants', to: '/restaurants' },
        { label: 'My Bookings', to: '/my-bookings' },
        { label: 'Customer Profile', to: '/profile' },
        { label: 'Group Dining Planner', to: '/group-dining' },
      ],
      quickFollowUps: [
        'Discover hotels with fine dining.',
        'Find a luxury restaurant.',
      ],
    };
  }

  // 1b. RESTORA Virtual Dining 3D & Seat Selection
  if (intent === 'virtual_dining') {
    const dinnerTimes = getSuggestedBookingTimes(context.tables, 'dinner');
    const featured = context.restaurants.slice(0, 2).map((r) =>
      toRestaurantCard(r, {
        explanation: 'Supports optional first-person 3D walkthrough and exact seat selection before reserving.',
        suggestedTimes: dinnerTimes,
      })
    );
    return {
      id,
      role: 'assistant',
      intent,
      timestamp: nowIso,
      text: 'RESTORA Virtual Dining lets you walk through architectural luxury dining rooms in optional first-person 3D, inspect tables and lounges, preview eye-level views from individual seats (such as T01-A or S01-A), and reserve directly.',
      restaurants: featured,
      actionLinks: [
        { label: 'Enter Oceanfront 3D Dining', to: '/virtual-dining/demo-rest-vagator-palms' },
        { label: 'Tour Surya Mahal in 3D', to: '/virtual-dining/demo-rest-surya-mahal' },
      ],
      quickFollowUps: ['Discover hotels with fine dining.', 'Find available tables.'],
    };
  }

  // 1c. Occasion Planning Intelligence (Birthday, Business Meeting, Anniversary)
  if (intent === 'occasion_planning') {
    const isBusiness =
      q.includes('business') || q.includes('executive') || q.includes('client') || q.includes('meeting');
    const isBirthday = q.includes('birthday') || q.includes('family') || q.includes('celebration');

    if (isBusiness) {
      const mumbaiHotel =
        catalogHotels.find((h) => h.id === 'hotel-imperial-colaba') ?? catalogHotels[0];
      const mumbaiVenue =
        context.restaurants.find((r) => r.id === 'demo-rest-marine-grand') ??
        context.restaurants.find((r) => r.city === 'Mumbai') ??
        context.restaurants[0];
      const businessTimes = getSuggestedBookingTimes(context.tables, 'lunch_business');

      return {
        id,
        role: 'assistant',
        intent,
        timestamp: nowIso,
        text: `For a business meeting, I recommend ${mumbaiVenue.name} inside ${mumbaiHotel.name}. It provides acoustic clarity, private boardroom tables, swift executive course pacing, and reliable weekday seating slots.`,
        hotels: [
          toHotelCard(
            mumbaiHotel,
            context.restaurants,
            'South Mumbai harbourfront flagship with private executive salons and boardroom hospitality.',
            businessTimes
          ),
        ],
        restaurants: [
          toRestaurantCard(mumbaiVenue, {
            explanation: 'Quiet architectural conservatory with private dining booths ideal for client conversations.',
            suggestedTimes: businessTimes,
          }),
        ],
        actionLinks: [
          { label: 'View The Imperial Colaba Spire', to: `/hotels/${mumbaiHotel.id}` },
          { label: 'Private Dining Suites', to: '/private-dining' },
        ],
        quickFollowUps: [
          'Find available tables.',
          'Explain the restaurant menu.',
          'Plan group dining for 8 guests.',
        ],
      };
    }

    if (isBirthday) {
      const jaipurHotel =
        catalogHotels.find((h) => h.id === 'hotel-amber-crown') ?? catalogHotels[0];
      const jaipurVenue =
        context.restaurants.find((r) => r.id === 'demo-rest-amber-terrace') ??
        context.restaurants.find((r) => r.city === 'Jaipur') ??
        context.restaurants[0];
      const goaVenue = context.restaurants.find((r) => r.id === 'demo-rest-vagator-palms');
      const celebrationTimes = getSuggestedBookingTimes(context.tables, 'celebration');

      const picks = [
        toRestaurantCard(jaipurVenue, {
          explanation: 'Candlelit fort-view rooftop terrace with live acoustic folk music and celebratory dessert service.',
          suggestedTimes: celebrationTimes,
        }),
        ...(goaVenue
          ? [
              toRestaurantCard(goaVenue, {
                explanation: 'Sunset oceanfront pavilions suited for lively milestone birthday dinners and group toasts.',
                suggestedTimes: celebrationTimes,
              }),
            ]
          : []),
      ];

      return {
        id,
        role: 'assistant',
        intent,
        timestamp: nowIso,
        text: `To plan a memorable birthday dinner, pair ${jaipurHotel.name} with ${jaipurVenue.name} for panoramic Pink City skyline seating, or choose oceanfront pavilions in Goa. You can also coordinate guest voting and per-person split estimates in our Group Dining Planner.`,
        hotels: [
          toHotelCard(
            jaipurHotel,
            context.restaurants,
            'Rooftop palace sanctuary in Jaipur designed for celebratory dinners and private terrace gatherings.',
            celebrationTimes
          ),
        ],
        restaurants: picks,
        actionLinks: [
          { label: 'View Amber Crown Pavilion', to: `/hotels/${jaipurHotel.id}` },
          { label: 'Open Group Dining Planner', to: '/group-dining' },
        ],
        quickFollowUps: [
          'Plan group dining for 8 guests.',
          'Find a rooftop dining experience.',
          'Show current dining offers & rewards.',
        ],
      };
    }

    // Default: Anniversary / Romantic Celebration
    const udaipurHotel =
      catalogHotels.find((h) => h.id === 'hotel-surya-grand-palace') ?? catalogHotels[0];
    const udaipurVenue =
      context.restaurants.find((r) => r.city === 'Udaipur') ?? context.restaurants[0];
    const celebrationTimes = getSuggestedBookingTimes(context.tables, 'celebration');

    return {
      id,
      role: 'assistant',
      intent,
      timestamp: nowIso,
      text: `For an anniversary evening, RESTORA Intelligence recommends pairing ${udaipurHotel.name} (${udaipurHotel.city}) with ${udaipurVenue.name}. Explore the lakeside palace story, review the royal tasting menu, or lock a golden-hour courtyard table.`,
      hotels: [
        toHotelCard(
          udaipurHotel,
          context.restaurants,
          'Heritage marble lakeside palace with boat arrival and private courtyard dining for anniversaries.',
          celebrationTimes
        ),
      ],
      restaurants: [
        toRestaurantCard(udaipurVenue, {
          explanation: 'Candlelit Lake Pichola courtyard seating paired with a 7-course Royal Rajasthani tasting menu.',
          suggestedTimes: celebrationTimes,
        }),
      ],
      actionLinks: [
        { label: `Explore ${udaipurHotel.name}`, to: '/hotels/hotel-surya-grand-palace' },
        { label: 'Open Occasion Planner', to: '/explore?tab=planner' },
      ],
      quickFollowUps: ['Discover hotels with fine dining.', 'Find available tables.'],
    };
  }

  // 1d. Luxury Hotels & Resorts with Fine Dining
  if (intent === 'luxury_hotels') {
    const filteredHotels = cityFilter
      ? catalogHotels.filter((h) => h.city.toLowerCase() === cityFilter.toLowerCase())
      : catalogHotels;
    const pool = filteredHotels.length > 0 ? filteredHotels : catalogHotels;
    const dinnerTimes = getSuggestedBookingTimes(context.tables, 'dinner');

    const sortedHotels = [...pool].sort((a, b) => {
      if (q.includes('oceanfront') || q.includes('beach')) {
        const aOcean = a.id === 'hotel-aurelia-palace' ? 1 : 0;
        const bOcean = b.id === 'hotel-aurelia-palace' ? 1 : 0;
        if (aOcean !== bOcean) return bOcean - aOcean;
      }
      return b.guestScore - a.guestScore;
    });

    const hotelCards = sortedHotels.slice(0, 3).map((h) =>
      toHotelCard(
        h,
        context.restaurants,
        `${h.propertyCategory} in ${h.city} featuring ${h.diningExperiences[0]?.title ?? 'signature fine dining'} and curated hospitality.`,
        dinnerTimes
      )
    );

    const locationNote = cityFilter
      ? filteredHotels.length > 0
        ? ` in ${cityFilter}`
        : ` (showing flagship destinations across India)`
      : '';

    return {
      id,
      role: 'assistant',
      intent,
      timestamp: nowIso,
      text: `Here are our flagship five-star hotels with signature fine dining${locationNote}. Each property links directly to its full hotel dossier, associated restaurants, and available evening seating times.`,
      hotels: hotelCards,
      actionLinks: [
        { label: 'The Aurelia Oceanfront Palace', to: '/hotels/hotel-aurelia-palace' },
        { label: 'Surya Grand Heritage Palace', to: '/hotels/hotel-surya-grand-palace' },
        { label: 'Open Discovery Hub', to: '/explore?tab=hotels' },
      ],
      quickFollowUps: [
        'Find a luxury restaurant.',
        'Plan a birthday dinner.',
        'Find a rooftop dining experience.',
      ],
    };
  }

  // 2. Booking Assistance (Current customer's own bookings only)
  if (intent === 'booking_assistance') {
    const myBookings: AiBookingSummary[] = context.customerBookings.slice(0, 3).map((b) => ({
      id: b.id,
      bookingCode: b.bookingCode,
      restaurantName: b.restaurantName,
      date: b.date,
      time: b.time,
      partySize: b.partySize,
      tableNumber: b.tableNumber,
      section: b.section,
      status: b.status,
    }));

    if (myBookings.length === 0) {
      return {
        id,
        role: 'assistant',
        intent,
        timestamp: nowIso,
        text: 'No saved reservations were found for your current session. I can recommend a dining room with open evening slots and guide you straight to the reservation flow.',
        restaurants: context.restaurants.slice(0, 2).map((r) =>
          toRestaurantCard(r, {
            explanation: 'Top-rated dining room with immediate evening availability.',
            suggestedTimes: getSuggestedBookingTimes(context.tables, 'dinner'),
          })
        ),
        quickFollowUps: ['Find a luxury restaurant.', 'Find available tables.'],
      };
    }

    return {
      id,
      role: 'assistant',
      intent,
      timestamp: nowIso,
      text: `You have ${myBookings.length} reservation${myBookings.length === 1 ? '' : 's'} saved in this session. Select any booking below to open your full timeline and QR menu.`,
      bookings: myBookings,
      quickFollowUps: ['Track my current order.', 'Find available tables.'],
    };
  }

  // 3. Available Tables Snapshot
  if (intent === 'table_availability') {
    const openTables = context.tables.filter((t) => {
      if (t.status !== 'available') return false;
      if (q.includes('window')) return t.tableCategory === 'window_side';
      if (q.includes('private')) return t.tableCategory === 'private_dining';
      if (q.includes('outdoor') || q.includes('garden')) return t.tableCategory === 'outdoor' || t.section === 'Garden';
      return true;
    });

    const fallbackOpen = openTables.length > 0 ? openTables : context.tables.filter((t) => t.status === 'available');
    const dinnerTimes = getSuggestedBookingTimes(context.tables, 'dinner');

    return {
      id,
      role: 'assistant',
      intent,
      timestamp: nowIso,
      text:
        fallbackOpen.length > 0
          ? `There are ${fallbackOpen.length} tables currently open on the simulated floor plan, with immediate evening seating at ${dinnerTimes.join(', ')}. Preview the floor map to reserve your preferred table.`
          : 'All tables in the current preview floor plan are reserved or occupied right now. Try selecting a later evening slot or exploring another dining room.',
      availableTables: fallbackOpen.slice(0, 5).map((t) => ({
        tableNumber: t.tableNumber,
        name: t.name,
        section: t.section,
        capacity: t.capacity,
        categoryLabel: TABLE_CATEGORY_LABELS[t.tableCategory] ?? t.tableCategory,
        status: t.status,
      })),
      restaurants: context.restaurants.slice(0, 1).map((r) =>
        toRestaurantCard(r, {
          explanation: `${fallbackOpen.length} floor tables currently open for tonight.`,
          suggestedTimes: dinnerTimes,
        })
      ),
      quickFollowUps: ['Explain the restaurant menu.', 'Track my current order.'],
    };
  }

  // 3b. Group Dining Planning
  if (intent === 'group_dining') {
    const celebrationTimes = getSuggestedBookingTimes(context.tables, 'celebration');
    const groupVenues = [...context.restaurants]
      .sort((a, b) => Number(b.rating_avg ?? 0) - Number(a.rating_avg ?? 0))
      .slice(0, 2)
      .map((r) =>
        toRestaurantCard(r, {
          explanation: 'Spacious banquet & private dining tables accommodating 6–12 guests with shared tasting platters.',
          suggestedTimes: celebrationTimes,
        })
      );

    return {
      id,
      role: 'assistant',
      intent,
      timestamp: nowIso,
      text: 'RESTORA includes a dedicated Group Dining Planner where guests can shortlist venues, vote on favorites, note dietary preferences, estimate per-person INR splits (including GST), and convert the winning venue into a reservation.',
      restaurants: groupVenues,
      actionLinks: [
        { label: 'Open Group Dining Planner', to: '/group-dining' },
        { label: 'Private Dining Suites', to: '/private-dining' },
      ],
      quickFollowUps: ['Plan a birthday dinner.', 'Find available tables.'],
    };
  }

  // 3c. Offers & Rewards Guidance
  if (intent === 'offers_rewards') {
    const dinnerTimes = getSuggestedBookingTimes(context.tables, 'dinner');
    const offerVenues = context.restaurants
      .filter((r) => Boolean(r.special_offer_label))
      .slice(0, 2)
      .map((r) =>
        toRestaurantCard(r, {
          explanation: r.special_offer_label ?? 'Eligible for RESTORA seasonal dining privileges.',
          suggestedTimes: dinnerTimes,
        })
      );

    return {
      id,
      role: 'assistant',
      intent,
      timestamp: nowIso,
      text: 'Active preview privileges include code RESTORA15 (15% off courtyard tasting menus), ROYALGOLD (complimentary saffron kulfi for Gold Tier diners), and redeemable RESTORA Reward points at simulated checkout.',
      restaurants:
        offerVenues.length > 0
          ? offerVenues
          : context.restaurants.slice(0, 2).map((r) =>
              toRestaurantCard(r, {
                explanation: 'Participates in RESTORA loyalty points earning.',
                suggestedTimes: dinnerTimes,
              })
            ),
      actionLinks: [
        { label: 'Browse All Offers', to: '/offers' },
        { label: 'My Rewards & Loyalty', to: '/rewards' },
      ],
      quickFollowUps: ['Plan group dining for 8 guests.', 'Find a luxury restaurant.'],
    };
  }

  // 4. Reservation Guidance
  if (intent === 'reservation_help') {
    const dinnerTimes = getSuggestedBookingTimes(context.tables, 'dinner');
    const topVenues = [...context.restaurants]
      .sort((a, b) => Number(b.rating_avg ?? 0) - Number(a.rating_avg ?? 0))
      .slice(0, 2)
      .map((r) =>
        toRestaurantCard(r, {
          explanation: 'Instant online reservation with interactive floor plan selection.',
          suggestedTimes: dinnerTimes,
        })
      );

    return {
      id,
      role: 'assistant',
      intent,
      timestamp: nowIso,
      text: 'Reserving on RESTORA takes four steps: choose a hotel or dining room, pick your date and party size, select an available time slot and table on our interactive floor map (or optional 3D room), and confirm your booking.',
      restaurants: topVenues,
      quickFollowUps: ['Find available tables.', 'Plan group dining for 8 guests.'],
    };
  }

  // 5. Food Recommendations & Menu Assistance
  if (intent === 'food_recommendation' || intent === 'menu_assistance') {
    let matches = context.menuItems.filter((item) => item.is_available);

    if (q.includes('vegan') || q.includes('plant')) {
      matches = matches.filter((m) => m.dietary === 'vegan');
    } else if (q.includes('vegetarian') || q.includes('veg')) {
      matches = matches.filter((m) => m.dietary === 'veg' || m.dietary === 'vegan');
    } else if (q.includes('dessert') || q.includes('sweet') || q.includes('drink')) {
      matches = matches.filter((m) => m.category_id === 'cat-desserts');
    } else if (q.includes('biryani')) {
      matches = matches.filter((m) => m.name.toLowerCase().includes('biryani'));
    } else if (q.includes('popular') || q.includes('signature')) {
      matches = matches.filter((m) => m.is_featured);
    }

    if (matches.length === 0) {
      matches = context.menuItems.filter((m) => m.is_featured).slice(0, 4);
    }

    const selectedDishes = matches.slice(0, 4).map(toFoodCard);
    const vegCount = context.menuItems.filter(
      (m) => m.is_available && (m.dietary === 'veg' || m.dietary === 'vegan')
    ).length;

    return {
      id,
      role: 'assistant',
      intent,
      timestamp: nowIso,
      text:
        intent === 'menu_assistance'
          ? `Our sample dining menu spans small plates, heritage mains, artisanal breads, and desserts (${vegCount} vegetarian & plant-based dishes currently marked available). Every item displays verified INR pricing and listed allergen disclosures:`
          : 'Here are chef-recommended dishes from our live catalog that match your request. Open the QR Menu to explore full course notes and dietary filters:',
      dishes: selectedDishes,
      actionLinks: [{ label: 'Open Interactive Menu', to: '/menu/demo-table-01' }],
      quickFollowUps: ['Recommend vegetarian restaurants.', 'Find available tables.'],
    };
  }

  // 6. Restaurant Discovery (Luxury, Rooftop, Vegetarian, Family, Budget, Romantic, Taste-Aware)
  if (intent === 'restaurant_discovery') {
    const cityMatches = cityFilter
      ? context.restaurants.filter((r) => r.city.toLowerCase() === cityFilter.toLowerCase())
      : context.restaurants;
    const approved = cityMatches.length > 0 ? cityMatches : context.restaurants;
    const locationNote = cityFilter
      ? cityMatches.length > 0
        ? ` in ${cityFilter}`
        : ` (no exact listing in ${cityFilter} yet — showing top venues across India)`
      : '';

    const rankedApproved = [...approved].sort((a, b) => {
      const sa = scoreRestaurantWithTaste(a, context).score;
      const sb = scoreRestaurantWithTaste(b, context).score;
      return sb - sa;
    });

    const dinnerTimes = getSuggestedBookingTimes(context.tables, 'dinner');

    // Specific cuisine check (e.g. Italian — gracefully explain catalog match!)
    if (q.includes('italian')) {
      const italianMatches = rankedApproved.filter((r) =>
        `${r.cuisine} ${r.description}`.toLowerCase().includes('italian')
      );
      if (italianMatches.length > 0) {
        return {
          id,
          role: 'assistant',
          intent,
          timestamp: nowIso,
          text: `Here are the Italian dining rooms available${locationNote}:`,
          restaurants: italianMatches.slice(0, 3).map((r) =>
            toRestaurantCard(r, {
              explanation: 'Matches your Italian dining query with open evening slots.',
              suggestedTimes: dinnerTimes,
            })
          ),
        };
      }
      const closest = rankedApproved.slice(0, 3).map((r) =>
        toRestaurantCard(r, {
          explanation: 'Top-rated wine-and-tasting room recommended as an alternative in our Indian hospitality catalog.',
          suggestedTimes: dinnerTimes,
        })
      );
      return {
        id,
        role: 'assistant',
        intent,
        timestamp: nowIso,
        text: `Our current curated preview collection specializes in Regional Indian, Coastal, and Heritage Fine Dining, so we do not have an Italian venue listed${locationNote} yet. Here are three top-rated wine-and-tasting dining rooms guests love for a similar relaxed evening:`,
        restaurants: closest,
        quickFollowUps: ['Find a luxury restaurant.', 'Recommend vegetarian restaurants.'],
      };
    }

    // Rooftop / Terrace Dining Experience
    if (q.includes('rooftop') || q.includes('terrace') || q.includes('sunset')) {
      const sunsetTimes = getSuggestedBookingTimes(context.tables, 'sunset_rooftop');
      const rooftopVenues = rankedApproved.filter((r) =>
        /(terrace|rooftop|palms|courtyard|deck|oceanfront|skyline)/i.test(
          `${r.name} ${r.cuisine} ${r.description}`
        )
      );
      const picks = (rooftopVenues.length > 0 ? rooftopVenues : rankedApproved)
        .slice(0, 3)
        .map((r) =>
          toRestaurantCard(r, {
            explanation: r.id === 'demo-rest-amber-terrace'
              ? 'Signature Pink City rooftop terrace overlooking Nahargarh Fort with lantern-lit tables.'
              : r.id === 'demo-rest-vagator-palms'
              ? 'Open-air cliffside ocean deck built for golden-hour sundowners and wood-fired coastal plates.'
              : 'Open-air heritage courtyard with scenic evening views and dedicated sunset seating.',
            suggestedTimes: sunsetTimes,
          })
        );

      const amberHotel = catalogHotels.find((h) => h.id === 'hotel-amber-crown');

      return {
        id,
        role: 'assistant',
        intent,
        timestamp: nowIso,
        text: `For a rooftop and open-air twilight experience${locationNote}, these venues offer panoramic terrace seating with prime sunset reservation slots starting at ${sunsetTimes[0]}:`,
        hotels: amberHotel
          ? [
              toHotelCard(
                amberHotel,
                context.restaurants,
                'Home to Jaipur’s lantern-lit rooftop haveli terrace and evening acoustic performances.',
                sunsetTimes
              ),
            ]
          : undefined,
        restaurants: picks,
        quickFollowUps: ['Plan a birthday dinner.', 'Discover hotels with fine dining.'],
      };
    }

    // Luxury Restaurant / Fine Dining
    if (q.includes('luxury') || q.includes('fine dining')) {
      const luxuryVenues = rankedApproved
        .filter((r) => r.price_tier >= 3)
        .slice(0, 3);
      const picks = (luxuryVenues.length > 0 ? luxuryVenues : rankedApproved.slice(0, 3)).map((r) => {
        const { tasteNote } = scoreRestaurantWithTaste(r, context);
        return toRestaurantCard(r, {
          explanation: tasteNote
            ? `Flagship fine-dining room (${Number(r.rating_avg ?? 4.8).toFixed(1)}★) — ${tasteNote}.`
            : `Flagship ${r.cuisine} dining room rated ${Number(r.rating_avg ?? 4.8).toFixed(1)}★ with curated tasting menus.`,
          suggestedTimes: dinnerTimes,
        });
      });

      const flagshipHotel =
        catalogHotels.find((h) =>
          picks[0] ? h.featuredRestaurantIds.includes(picks[0].id) : false
        ) ?? catalogHotels[0];

      return {
        id,
        role: 'assistant',
        intent,
        timestamp: nowIso,
        text: `Here are RESTORA’s highest-rated luxury fine-dining rooms${locationNote}, ranked using our curated catalog and your current Customer Taste Profile:`,
        restaurants: picks,
        hotels: flagshipHotel
          ? [
              toHotelCard(
                flagshipHotel,
                context.restaurants,
                `Luxury hotel companion hosting ${picks[0]?.name ?? 'signature fine dining'}.`,
                dinnerTimes
              ),
            ]
          : undefined,
        quickFollowUps: ['Discover hotels with fine dining.', 'Find available tables.'],
      };
    }

    // Vegetarian restaurants
    if (
      (q.includes('vegetarian') || q.includes('veg')) &&
      (q.includes('restaurant') || q.includes('dining') || q.includes('place'))
    ) {
      const vegSorted = [...rankedApproved].sort((a, b) => {
        const aVeg = /(south indian|temple|rajasthani|thali|vegetarian|haveli)/i.test(`${a.cuisine} ${a.description}`) ? 1 : 0;
        const bVeg = /(south indian|temple|rajasthani|thali|vegetarian|haveli)/i.test(`${b.cuisine} ${b.description}`) ? 1 : 0;
        return bVeg - aVeg;
      });
      const vegRestaurants = vegSorted.slice(0, 3).map((r) =>
        toRestaurantCard(r, {
          explanation: `Dedicated vegetarian tasting courses and plant-forward regional specialties in ${r.city}.`,
          suggestedTimes: dinnerTimes,
        })
      );
      const vegDishes = context.menuItems
        .filter((m) => m.is_available && (m.dietary === 'veg' || m.dietary === 'vegan'))
        .slice(0, 2)
        .map(toFoodCard);
      return {
        id,
        role: 'assistant',
        intent,
        timestamp: nowIso,
        text: `Here are top-rated vegetarian-friendly restaurants${locationNote}, paired with verified plant-forward dishes from our live menu:`,
        restaurants: vegRestaurants,
        dishes: vegDishes,
        quickFollowUps: ['Explain the restaurant menu.', 'Find available tables.'],
      };
    }

    // Family dining
    if (q.includes('family') || q.includes('group') || q.includes('celebration')) {
      const familyMatches = [...rankedApproved].slice(0, 3).map((r) =>
        toRestaurantCard(r, {
          explanation: 'Spacious family tables, private dining alcoves, and shareable regional courses.',
          suggestedTimes: dinnerTimes,
        })
      );
      return {
        id,
        role: 'assistant',
        intent,
        timestamp: nowIso,
        text: `For memorable family dining${locationNote}, these welcoming venues offer generous sharing platters and spacious seating:`,
        restaurants: familyMatches,
        quickFollowUps: ['Plan group dining for 8 guests.', 'Show popular dishes.'],
      };
    }

    // Budget friendly / Under ₹1,000
    if (
      q.includes('budget') ||
      q.includes('affordable') ||
      q.includes('value') ||
      q.includes('under 1000') ||
      q.includes('under ₹1,000') ||
      q.includes('under ₹1000')
    ) {
      const budgetMatches = [...approved]
        .sort((a, b) => a.price_tier - b.price_tier || Number(b.rating_avg ?? 0) - Number(a.rating_avg ?? 0))
        .slice(0, 3)
        .map((r) =>
          toRestaurantCard(r, {
            explanation: `Accessible price tier (${formatPriceTierLabel(r.price_tier).split(' · ')[0]}) with strong guest ratings.`,
            suggestedTimes: dinnerTimes,
          })
        );
      const underThousandDishes = context.menuItems
        .filter((m) => m.is_available && m.price_cents / 100 <= 1000)
        .slice(0, 2)
        .map(toFoodCard);
      return {
        id,
        role: 'assistant',
        intent,
        timestamp: nowIso,
        text: `Here are the best-value dining rooms${locationNote} sorted from accessible price tiers upward, along with signature dinner picks under ₹1,000:`,
        restaurants: budgetMatches,
        dishes: underThousandDishes,
        quickFollowUps: ['Recommend vegetarian restaurants.', 'Find available tables.'],
      };
    }

    // Romantic / For Two
    if (q.includes('for two') || q.includes('couple') || q.includes('romantic') || q.includes('date')) {
      const intimateMatches = [...rankedApproved].slice(0, 3).map((r) =>
        toRestaurantCard(r, {
          explanation: 'Candlelit courtyard or waterfront tables tailored for an intimate dinner for two.',
          suggestedTimes: dinnerTimes,
        })
      );
      return {
        id,
        role: 'assistant',
        intent,
        timestamp: nowIso,
        text: `For an intimate romantic evening${locationNote}, I recommend these top-rated dining rooms with candlelit courtyard and lakeside tables:`,
        restaurants: intimateMatches,
        quickFollowUps: ['Discover hotels with fine dining.', 'Find available tables.'],
      };
    }

    // Near me (sort by distance_km)
    if (q.includes('near me') || q.includes('nearby') || q.includes('closest')) {
      const nearby = [...approved]
        .sort((a, b) => Number(a.distance_km ?? 99) - Number(b.distance_km ?? 99))
        .slice(0, 3)
        .map((r) =>
          toRestaurantCard(r, {
            explanation: `Ranked by proximity in our curated city catalog (${r.neighborhood || r.city}).`,
            suggestedTimes: dinnerTimes,
          })
        );
      return {
        id,
        role: 'assistant',
        intent,
        timestamp: nowIso,
        text: `Here are the closest curated dining rooms${locationNote}, ordered by catalog proximity:`,
        restaurants: nearby,
        quickFollowUps: ['Find available tables.', 'Explain the restaurant menu.'],
      };
    }

    // City or cuisine keyword match
    const keywordMatches = rankedApproved.filter((r) => {
      const hay = `${r.name} ${r.cuisine} ${r.city} ${r.neighborhood ?? ''} ${r.description}`.toLowerCase();
      return q
        .split(/\s+/)
        .filter((token) => token.length > 3 && !['find', 'show', 'best', 'good', 'restaurant', 'restaurants', 'with'].includes(token))
        .some((token) => hay.includes(token));
    });

    const results = (keywordMatches.length > 0 ? keywordMatches : rankedApproved)
      .slice(0, 3)
      .map((r) => {
        const { tasteNote } = scoreRestaurantWithTaste(r, context);
        return toRestaurantCard(r, {
          explanation: tasteNote
            ? `Recommended because it ${tasteNote}.`
            : `Curated ${r.cuisine} dining room in ${r.city} rated ${Number(r.rating_avg ?? 4.7).toFixed(1)}★.`,
          suggestedTimes: dinnerTimes,
        });
      });

    return {
      id,
      role: 'assistant',
      intent,
      timestamp: nowIso,
      text:
        keywordMatches.length > 0
          ? `I found ${results.length} matching dining room${results.length === 1 ? '' : 's'}${locationNote} for your request:`
          : `Here are three signature dining rooms featured on RESTORA${locationNote} right now:`,
      restaurants: results,
      quickFollowUps: ['Discover hotels with fine dining.', 'Find available tables.'],
    };
  }

  // 7. Honest Fallback for Unsupported Queries
  return {
    id,
    role: 'assistant',
    intent: 'fallback',
    timestamp: nowIso,
    text: 'I am RESTORA AI, a simulated local hospitality concierge. I can recommend luxury hotels and restaurants, suggest cuisines and booking times from our preview catalog, help plan special occasions or group dining, explain menus, and guide you around RESTORA.',
    quickFollowUps: [
      'Find a luxury restaurant.',
      'Discover hotels with fine dining.',
      'Plan a birthday dinner.',
      'Find a rooftop dining experience.',
    ],
  };
}

export const localRestoraAiService: RestoraAiService = {
  respond: (query, context) => generateRestoraAiResponse(query, context),
};
