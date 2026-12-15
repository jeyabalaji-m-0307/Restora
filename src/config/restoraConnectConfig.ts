/**
 * ============================================================================
 * RESTORA CONNECT — CENTRALIZED SOCIAL DEMO CONFIGURATION
 * (src/config/restoraConnectConfig.ts)
 * ============================================================================
 * Single central settings file for RESTORA Connect demonstration profiles,
 * community highlights, hospitality stories, and upcoming events.
 *
 * IMPORTANT DEMO RULES:
 * - Official social media accounts are NOT connected in this stage.
 * - Do NOT invent official usernames, verified profile URLs, or live OAuth tokens.
 * - Future official social URLs can be entered here or via Admin Network Centre
 *   -> RESTORA Connect Demo Manager without modifying UI components.
 * ============================================================================
 */

export type SocialPlatformId =
  | 'instagram'
  | 'facebook'
  | 'youtube'
  | 'linkedin'
  | 'x'
  | 'whatsapp';

export interface SocialPlatformDemoEntry {
  id: SocialPlatformId;
  name: string;
  badgeText: string;
  demoModeLabel: string;
  description: string;
  contentPreviewTitle: string;
  contentPreviewSnippet: string;
  /** Future official URL — intentionally empty until official account details are provided */
  configuredProfileUrl: string;
  isEnabledInDemo: boolean;
  accentHex: string;
}

export interface HospitalityStoryItem {
  id: string;
  title: string;
  category: 'Culinary Craft' | 'Architecture' | 'Community' | 'Events';
  location: string;
  summary: string;
  publishedLabel: string;
  featuredPlatform: SocialPlatformId;
}

export interface ConnectEventAnnouncement {
  id: string;
  title: string;
  dateLabel: string;
  city: string;
  venueName: string;
  description: string;
  statusLabel: 'Demo Preview' | 'Upcoming Showcase';
}

export interface RestoraConnectSettings {
  bannerLabel: string;
  subBannerNotice: string;
  platforms: SocialPlatformDemoEntry[];
  stories: HospitalityStoryItem[];
  announcements: ConnectEventAnnouncement[];
}

export const RESTORA_CONNECT_STORAGE_KEY = 'restora_connect_demo_config_v1';

export const DEFAULT_RESTORA_CONNECT_SETTINGS: RestoraConnectSettings = {
  bannerLabel: 'Demo Mode | Official Social Accounts Coming Soon',
  subBannerNotice:
    'RESTORA Connect is currently operating in frontend demonstration mode. Official social handles, verified profile links, and publishing integrations will be activated once official account credentials are provided.',
  platforms: [
    {
      id: 'instagram',
      name: 'Instagram',
      badgeText: 'Demo Preview',
      demoModeLabel: 'Official Instagram Handle Pending',
      description:
        'Visual culinary stories, candlelit courtyard reels, plated tasting previews, and heritage hotel interiors.',
      contentPreviewTitle: 'Heritage Dining Reels & Chef Plating Highlights',
      contentPreviewSnippet:
        'Sample visual showcase: twilight courtyard tables, saffron dessert service, and regional Indian chef features.',
      configuredProfileUrl: '',
      isEnabledInDemo: true,
      accentHex: '#C13584',
    },
    {
      id: 'facebook',
      name: 'Facebook',
      badgeText: 'Demo Preview',
      demoModeLabel: 'Official Facebook Page Pending',
      description:
        'City dining calendars, seasonal festival menus, family banquet announcements, and guest community stories.',
      contentPreviewTitle: 'City Dining Guides & Weekend Table Releases',
      contentPreviewSnippet:
        'Sample community post: festive thali previews across Chennai, Madurai, Jaipur, and Kochi partner venues.',
      configuredProfileUrl: '',
      isEnabledInDemo: true,
      accentHex: '#1877F2',
    },
    {
      id: 'youtube',
      name: 'YouTube',
      badgeText: 'Demo Preview',
      demoModeLabel: 'Official YouTube Channel Pending',
      description:
        'Long-form chef interviews, architectural walkthroughs of heritage properties, and virtual dining tours.',
      contentPreviewTitle: 'RESTORA Kitchen Chronicles & Property Films',
      contentPreviewSnippet:
        'Sample video story: behind the craft of slow-cooked Mewari cuisine and coastal Malabar spice kitchens.',
      configuredProfileUrl: '',
      isEnabledInDemo: true,
      accentHex: '#FF0000',
    },
    {
      id: 'linkedin',
      name: 'LinkedIn',
      badgeText: 'Demo Preview',
      demoModeLabel: 'Official LinkedIn Page Pending',
      description:
        'Hospitality technology insights, partner hotel announcements, culinary leadership spotlights, and network expansion.',
      contentPreviewTitle: 'Hospitality Network & Partner Updates',
      contentPreviewSnippet:
        'Sample briefing: how RESTORA unifies QR table menus, KDS operations, and curated guest discovery.',
      configuredProfileUrl: '',
      isEnabledInDemo: true,
      accentHex: '#0A66C2',
    },
    {
      id: 'x',
      name: 'X',
      badgeText: 'Demo Preview',
      demoModeLabel: 'Official X Account Pending',
      description:
        'Real-time pop-up chef dinners, instant weekend reservation openings, and city culinary dispatches.',
      contentPreviewTitle: 'Live Culinary Dispatches & Chef Pop-Ups',
      contentPreviewSnippet:
        'Sample dispatch: weekend tasting seat releases and seasonal coastal harvest announcements.',
      configuredProfileUrl: '',
      isEnabledInDemo: true,
      accentHex: '#14171A',
    },
    {
      id: 'whatsapp',
      name: 'WhatsApp',
      badgeText: 'Demo Preview',
      demoModeLabel: 'Official WhatsApp Concierge Pending',
      description:
        'Table reservation reminders, digital QR menu sharing, and opt-in hospitality concierge updates.',
      contentPreviewTitle: 'Guest Concierge & Reservation Updates (Demo)',
      contentPreviewSnippet:
        'Sample concierge card: share booking passes and table QR menu links with dining companions.',
      configuredProfileUrl: '',
      isEnabledInDemo: true,
      accentHex: '#25D366',
    },
  ],
  stories: [
    {
      id: 'story-1',
      title: 'Twilight Courtyard Dining Across Tamil Nadu & Rajasthan',
      category: 'Architecture',
      location: 'Chennai · Madurai · Udaipur',
      summary:
        'Exploring how heritage stone arches, warm brass lighting, and open courtyards shape unhurried evening hospitality.',
      publishedLabel: 'Editorial Demo Feature',
      featuredPlatform: 'instagram',
    },
    {
      id: 'story-2',
      title: 'Zero-Friction Table QR Ordering Without Losing Personal Service',
      category: 'Culinary Craft',
      location: 'Bengaluru · Mumbai · Kochi',
      summary:
        'How table-specific QR menus pair digital dietary clarity with attentive floor captains and live kitchen tickets.',
      publishedLabel: 'Hospitality Demo Story',
      featuredPlatform: 'linkedin',
    },
    {
      id: 'story-3',
      title: 'Coastal Harvest & Spice Wharf Tasting Menus',
      category: 'Community',
      location: 'Goa · Thoothukudi · Kochi',
      summary:
        'Celebrating line-caught seafood, heirloom pepper varieties, and coastal culinary traditions across India.',
      publishedLabel: 'Community Highlight (Demo)',
      featuredPlatform: 'youtube',
    },
  ],
  announcements: [
    {
      id: 'evt-1',
      title: 'Southern Heritage Culinary Showcase (Demo Announcement)',
      dateLabel: 'Upcoming Seasonal Preview',
      city: 'Chennai & Coimbatore',
      venueName: 'Dakshin Mandapam & Partner Courtyards',
      description:
        'A curated weekend celebration of Chettinad, Kongunadu, and Thanjavur heirloom recipes.',
      statusLabel: 'Demo Preview',
    },
    {
      id: 'evt-2',
      title: 'Twilight Rooftop Tasting Series (Demo Announcement)',
      dateLabel: 'Upcoming Seasonal Preview',
      city: 'Jaipur & Udaipur',
      venueName: 'Amber Terrace & Surya Mahal',
      description:
        'Six-course live charcoal and saffron tasting evenings under starlit rooftop terraces.',
      statusLabel: 'Upcoming Showcase',
    },
  ],
};

export function loadRestoraConnectSettings(): RestoraConnectSettings {
  if (typeof window === 'undefined') return DEFAULT_RESTORA_CONNECT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(RESTORA_CONNECT_STORAGE_KEY);
    if (!raw) return DEFAULT_RESTORA_CONNECT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<RestoraConnectSettings>;
    return {
      bannerLabel: parsed.bannerLabel || DEFAULT_RESTORA_CONNECT_SETTINGS.bannerLabel,
      subBannerNotice:
        parsed.subBannerNotice || DEFAULT_RESTORA_CONNECT_SETTINGS.subBannerNotice,
      platforms:
        Array.isArray(parsed.platforms) && parsed.platforms.length > 0
          ? parsed.platforms
          : DEFAULT_RESTORA_CONNECT_SETTINGS.platforms,
      stories:
        Array.isArray(parsed.stories) && parsed.stories.length > 0
          ? parsed.stories
          : DEFAULT_RESTORA_CONNECT_SETTINGS.stories,
      announcements:
        Array.isArray(parsed.announcements) && parsed.announcements.length > 0
          ? parsed.announcements
          : DEFAULT_RESTORA_CONNECT_SETTINGS.announcements,
    };
  } catch {
    return DEFAULT_RESTORA_CONNECT_SETTINGS;
  }
}

export function saveRestoraConnectSettings(next: RestoraConnectSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RESTORA_CONNECT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}
