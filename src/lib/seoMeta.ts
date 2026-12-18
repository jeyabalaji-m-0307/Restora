export interface RouteSeoMetadata {
  title: string;
  description: string;
  canonicalPath: string;
  robots: 'index, follow' | 'noindex, nofollow';
}

interface RouteSeoRule {
  prefix: string;
  exact?: boolean;
  title: string;
  description: string;
  robots?: 'index, follow' | 'noindex, nofollow';
}

const DEFAULT_TITLE = 'RESTORA — Where Dining Meets Digital.';
const DEFAULT_DESCRIPTION =
  'RESTORA — Where Dining Meets Digital. Discover verified Indian restaurants and luxury hotels, explore digital QR menus, reserve tables with 3D seating, and manage hospitality operations.';

const ROUTE_SEO_RULES: RouteSeoRule[] = [
  {
    prefix: '/owner',
    title: 'Owner Command Centre | RESTORA',
    description:
      'RESTORA Owner Command Centre for hospitality teams managing live reservations, tables, QR menus, staff, and analytics.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/admin',
    title: 'Admin Network Centre | RESTORA',
    description:
      'RESTORA Administrator Network Centre for business verification, governance, and platform operations.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/staff',
    title: 'Staff Portal | RESTORA',
    description:
      'RESTORA Staff Operations Portal for table assignments, Kitchen Order Tickets, and live guest arrivals.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/direction',
    title: 'Direction & Google Maps Navigation | RESTORA',
    description:
      'Find verified Indian hotels and restaurants by city, inspect coordinates, and launch Google Maps directions directly.',
    robots: 'index, follow',
  },
  {
    prefix: '/directions',
    title: 'Direction & Google Maps Navigation | RESTORA',
    description:
      'Find verified Indian hotels and restaurants by city, inspect coordinates, and launch Google Maps directions directly.',
    robots: 'index, follow',
  },
  {
    prefix: '/restaurants/',
    title: 'Restaurant & Digital Menu | RESTORA',
    description:
      'View verified restaurant details, authentic digital QR menus, operating hours, seating availability, and instant booking.',
    robots: 'index, follow',
  },
  {
    prefix: '/restaurants',
    title: 'Discover Restaurants Across India | RESTORA',
    description:
      'Browse verified luxury restaurants, signature cuisine styles, seating categories, and live table availability across Indian cities.',
    robots: 'index, follow',
  },
  {
    prefix: '/restaurant',
    title: 'Restaurant & Digital Menu | RESTORA',
    description:
      'View verified restaurant details, authentic digital QR menus, operating hours, seating availability, and instant booking.',
    robots: 'index, follow',
  },
  {
    prefix: '/hotels',
    title: 'Hotel & Hospitality Profile | RESTORA',
    description:
      'Explore luxury hospitality properties, amenities, partner restaurants, coordinates, and direct reservation options on RESTORA.',
    robots: 'index, follow',
  },
  {
    prefix: '/hotel',
    title: 'Hotel & Hospitality Profile | RESTORA',
    description:
      'Explore luxury hospitality properties, amenities, partner restaurants, coordinates, and direct reservation options on RESTORA.',
    robots: 'index, follow',
  },
  {
    prefix: '/explore',
    title: 'Explore Indian Cities & Hospitality | RESTORA',
    description:
      'Discover India-wide culinary destinations, luxury heritage hotels, regional specialities, and curated dining experiences.',
    robots: 'index, follow',
  },
  {
    prefix: '/global-network',
    title: 'Explore Indian Cities & Hospitality | RESTORA',
    description:
      'Discover India-wide culinary destinations, luxury heritage hotels, regional specialities, and curated dining experiences.',
    robots: 'index, follow',
  },
  {
    prefix: '/reservations',
    title: 'Table Reservations | RESTORA',
    description:
      'Reserve dining tables with verified real-time seat availability, instant confirmation codes, and digital passes on RESTORA.',
    robots: 'index, follow',
  },
  {
    prefix: '/my-bookings',
    title: 'My Bookings & Order Tracking | RESTORA',
    description:
      'Track upcoming table reservations, live kitchen order progress, and dining passes on RESTORA.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/virtual-dining',
    title: '3D Virtual Dining Room | RESTORA',
    description:
      'Explore interactive 3D restaurant floor layouts, lighting presets, and selectable individual seats before reserving.',
    robots: 'index, follow',
  },
  {
    prefix: '/menu',
    title: 'Digital QR Menu | RESTORA',
    description:
      'Browse interactive digital table QR menus, customize orders, and send live requests directly to restaurant kitchens.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/profile',
    title: 'Customer Profile | RESTORA',
    description: 'Manage your RESTORA dining profile, saved venues, payment preferences, and account settings.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/notifications',
    title: 'Notifications & Alerts | RESTORA',
    description: 'Real-time reservation, seating, and kitchen order updates for RESTORA diners.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/checkout',
    title: 'Checkout & Settlement | RESTORA',
    description: 'Review your dining summary and authorized settlement method on RESTORA.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/offers',
    title: 'Dining Privileges & Offers | RESTORA',
    description: 'Explore seasonal culinary showcases and partner dining privileges across RESTORA.',
    robots: 'index, follow',
  },
  {
    prefix: '/favorites',
    title: 'Saved Restaurants | RESTORA',
    description: 'Quick access to your bookmarked restaurants and luxury hotels on RESTORA.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/support',
    title: 'Customer Support | RESTORA',
    description: 'Get help with reservations, digital menus, refunds, and hospitality inquiries on RESTORA.',
    robots: 'index, follow',
  },
  {
    prefix: '/partners',
    title: 'Partner Hospitality Portfolio | RESTORA',
    description: 'Browse curated Indian hospitality collections and dining destinations partnered with RESTORA.',
    robots: 'index, follow',
  },
  {
    prefix: '/privacy-policy',
    title: 'Privacy Policy | RESTORA',
    description: 'Read how RESTORA handles personal information, authentication data, and compliance requests.',
    robots: 'index, follow',
  },
  {
    prefix: '/terms',
    title: 'Terms & Conditions | RESTORA',
    description: 'Terms governing RESTORA guest reservations, restaurant partnerships, and platform access.',
    robots: 'index, follow',
  },
  {
    prefix: '/cancellation-policy',
    title: 'Cancellation & Refund Policy | RESTORA',
    description: 'Transparent reservation cancellation and refund policy terms on RESTORA.',
    robots: 'index, follow',
  },
  {
    prefix: '/legal',
    title: 'Legal & Privacy | RESTORA',
    description: 'Legal disclosures, privacy rights, and compliance notices for RESTORA.',
    robots: 'index, follow',
  },
  {
    prefix: '/signup/restaurant',
    title: 'Register Your Restaurant | RESTORA',
    description:
      'Onboard your hotel or restaurant to RESTORA with verified venue profiles, 3D dining studios, and QR table service.',
    robots: 'index, follow',
  },
  {
    prefix: '/about',
    title: 'About RESTORA — Where Dining Meets Digital.',
    description:
      'Learn about RESTORA, our Mocha Brown, Platinum Silver, and Pale Lavender Liquid Crystal design philosophy, and hospitality architecture.',
    robots: 'index, follow',
  },
  {
    prefix: '/login',
    title: 'Guest Sign In | RESTORA',
    description: 'Sign in securely to your RESTORA dining account.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/register',
    title: 'Create Account | RESTORA',
    description: 'Register for a RESTORA guest dining account with verified email security.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/forgot-password',
    title: 'Reset Password | RESTORA',
    description: 'Request a secure password reset link for your RESTORA account.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/reset-password',
    title: 'Update Password | RESTORA',
    description: 'Choose a new password for your RESTORA account.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/verify-email',
    title: 'Verify Your Email | RESTORA',
    description: 'Verify your RESTORA account email address to activate full dining features.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/auth',
    title: 'Account Verification | RESTORA',
    description: 'RESTORA authentication callback and verification status.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/setup',
    title: 'Environment Diagnostics | RESTORA',
    description: 'RESTORA environment and configuration setup view.',
    robots: 'noindex, nofollow',
  },
  {
    prefix: '/unauthorized',
    title: 'Access Restricted | RESTORA',
    description: 'Role verification check for protected RESTORA workspaces.',
    robots: 'noindex, nofollow',
  },
];

/**
 * Resolves route-level page title, meta description, canonical path, and robots directives cleanly.
 */
export function resolveRouteSeoMetadata(pathname: string): RouteSeoMetadata {
  const normalized = !pathname || pathname === '/' ? '/' : pathname.replace(/\/+$/, '') || '/';
  const canonicalPath = normalized === '/home' ? '/' : normalized;

  if (canonicalPath === '/') {
    return {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      canonicalPath: '/',
      robots: 'index, follow',
    };
  }

  const match = ROUTE_SEO_RULES.find((rule) => {
    if (rule.exact) return canonicalPath === rule.prefix;
    if (rule.prefix.endsWith('/')) return canonicalPath.startsWith(rule.prefix);
    return canonicalPath === rule.prefix || canonicalPath.startsWith(`${rule.prefix}/`);
  });

  if (!match) {
    return {
      title: DEFAULT_TITLE,
      description: DEFAULT_DESCRIPTION,
      canonicalPath,
      robots: 'index, follow',
    };
  }

  return {
    title: match.title,
    description: match.description,
    canonicalPath,
    robots: match.robots ?? 'index, follow',
  };
}
