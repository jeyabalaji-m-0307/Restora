import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MapPin, Phone, QrCode, Shield, Store, Users } from 'lucide-react';
import { isDemoModeEnabled } from '../../config/environment';
import { RestoraLogo } from '../brand/RestoraLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-20 border-t border-[#6F4E37]/15 dark:border-white/12 bg-gradient-to-b from-[#E6E0F0]/55 via-[#E5E4E2]/70 to-[#DFDCE4]/85 dark:from-[#1D1714] dark:via-[#191412] dark:to-[#14100E] backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#6F4E37]/14 dark:border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center">
              <RestoraLogo size="md" showTagline />
            </Link>
            <p className="text-sm text-[var(--role-text-muted)] leading-relaxed max-w-sm">
              Discover extraordinary restaurants, explore seasonal menus, and reserve your exact
              table with precision across India’s finest culinary destinations.
            </p>
            <div className="space-y-2 pt-1 text-xs text-[var(--role-text-muted)]">
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
                <span>Mumbai · Delhi · Jaipur · Udaipur · Goa · Chennai</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
                <span>concierge@restora.dining</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0" />
                <span>+91 22 4890 2200 · Concierge 10:00 – 23:00 IST</span>
              </p>
            </div>
          </div>

          {/* Discover */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              Discover
            </h3>
            <ul className="space-y-2.5 text-sm text-[var(--role-text-muted)]">
              <li>
                <Link to="/" className="hover:text-[#6F4E37] dark:hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  to="/explore"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  Explore Experiences
                </Link>
              </li>
              <li>
                <Link
                  to="/restaurants"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  All Restaurants
                </Link>
              </li>
              <li>
                <Link
                  to="/direction"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors font-semibold text-[#6F4E37] dark:text-[#E6E0F0]"
                >
                  Direction &amp; Maps
                </Link>
              </li>
              <li>
                <Link
                  to="/offers"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  Dining Offers
                </Link>
              </li>
              <li>
                <Link
                  to="/virtual-dining"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors font-semibold text-[#6F4E37] dark:text-[#E6E0F0]"
                >
                  RESTORA Virtual Dining (3D)
                </Link>
              </li>
              <li>
                <Link
                  to="/explore?tab=hotels"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  Luxury Hotel Collection
                </Link>
              </li>
              <li>
                <Link
                  to="/explore?tab=global"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  Global Hospitality Network
                </Link>
              </li>
              <li>
                <Link
                  to="/partners"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  Partner Portfolios
                </Link>
              </li>
              <li>
                <Link
                  to="/private-dining"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  Private Dining &amp; Events
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  About RESTORA
                </Link>
              </li>
              <li>
                <Link
                  to="/connect"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors font-semibold text-[#6F4E37] dark:text-[#E6E0F0]"
                >
                  RESTORA Connect (Demo)
                </Link>
              </li>
            </ul>
          </div>

          {/* Diner Account */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              For Diners
            </h3>
            <ul className="space-y-2.5 text-sm text-[var(--role-text-muted)]">
              <li>
                <Link
                  to="/my-bookings"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  My Bookings
                </Link>
              </li>
              <li>
                <Link
                  to="/rewards"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  RESTORA Rewards
                </Link>
              </li>
              <li>
                <Link
                  to="/waitlist"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  Smart Waitlist
                </Link>
              </li>
              <li>
                <Link
                  to="/group-dining"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  Group Dining Planner
                </Link>
              </li>
              <li>
                <Link
                  to="/support"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  Guest Support Center
                </Link>
              </li>
              <li>
                <Link
                  to="/favorites"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  Saved Favorites
                </Link>
              </li>
              <li>
                <Link
                  to="/profile"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  Diner Profile
                </Link>
              </li>
              <li>
                <Link
                  to="/menu"
                  className="inline-flex items-center gap-1.5 hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  <QrCode className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                  <span>Interactive 3D QR Menu</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className="hover:text-[#6F4E37] dark:hover:text-white transition-colors"
                >
                  Customer Login / Register
                </Link>
              </li>
            </ul>
          </div>

          {/* Dedicated Portals */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
              Hospitality Portals
            </h3>
            <div className="space-y-2">
              <Link
                to="/owner"
                className="crystal-glass rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/40 transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Store className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                  Restaurant Owner Portal
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              </Link>
              <Link
                to="/staff"
                className="crystal-glass rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/40 transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                  Staff &amp; Floor Portal
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              </Link>
              <Link
                to="/admin"
                className="crystal-glass rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-[#2C1E15] dark:text-[#F4F1F8] hover:border-[#6F4E37]/40 transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Shield className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                  Platform Admin Console
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-6 lg:pr-52 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--role-text-muted)]">
          <p>© {new Date().getFullYear()} RESTORA Hospitality Technologies. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link to="/legal/privacy" className="hover:text-[#6F4E37] dark:hover:text-white">
              Privacy Policy (DPDP)
            </Link>
            <span>·</span>
            <Link to="/legal/terms" className="hover:text-[#6F4E37] dark:hover:text-white">
              Terms &amp; Conditions
            </Link>
            <span>·</span>
            <Link to="/legal/cancellation-refund" className="hover:text-[#6F4E37] dark:hover:text-white">
              Cancellation &amp; Refund
            </Link>
            <span>·</span>
            <span>
              Where Dining Meets Digital.
              {isDemoModeEnabled() ? ' · Preview Mode' : ' · Production Network'}
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
