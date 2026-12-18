import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Accessibility,
  Activity,
  Award,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Copy,
  CreditCard,
  Edit3,
  Gift,
  Heart,
  History,
  Image as ImageIcon,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  MessageSquare,
  Pencil,
  Phone,
  Plus,
  QrCode,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  Upload,
  UserRound,
  Utensils,
  Wallet,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  GlassInput,
  GlassModal,
  LiquidGlassRadio,
  LiquidGlassSelect,
  LiquidGlassSwitch,
} from '../../components/crystal';
import { NightModeCard } from '../../components/crystal/NightModeCard';
import { DigitalDiningPassCard } from '../../components/profile/DigitalDiningPassCard';
import { EditProfileModal } from '../../components/profile/EditProfileModal';
import { GiftCardsStudioPanel } from '../../components/profile/GiftCardsStudioPanel';
import { MembershipAndRewardsPanel } from '../../components/profile/MembershipAndRewardsPanel';
import {
  CustomerFavoritesPanel,
  CustomerReviewHistoryPanel,
} from '../../components/profile/ProfileFavoritesAndReviewsPanels';
import { ProfilePhotoModal } from '../../components/profile/ProfilePhotoModal';
import {
  AccessibilityPreferencesPanel,
  CustomerOrderHistoryPanel,
  CustomerSupportAndActivityPanel,
  TasteProfilePanel,
} from '../../components/profile/ProfileRestora3Panels';
import {
  PaymentStatusBadge,
  TransactionReceiptModal,
} from '../../components/profile/TransactionReceiptModal';
import { useToast } from '../../components/ui';
import { LuxuryPicture } from '../../components/visual/LuxuryPicture';
import { isDemoModeEnabled } from '../../config/environment';
import { CULINARY_MEDIA, LUXURY_HOTEL_MEDIA } from '../../config/media';
import { isValidIndianPinCode } from '../../data/indiaGeography';
import { formatINR } from '../../data/indianDemoData';
import { useAuth } from '../../hooks/useAuth';
import { useCustomerPayments } from '../../hooks/useCustomerPayments';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';
import {
  COUNTRY_CALLING_CODES,
  normalizeToE164Phone,
  splitPhoneCountryCode,
} from '../../lib/indianPhone';
import {
  livePlatformService,
  type LiveNotificationPreferences,
  type LiveUserAddressRow,
} from '../../services/livePlatformService';
import { uploadUserAvatar } from '../../services/storageService';
import {
  DEFAULT_CONTACT_PREFERENCES,
  filterAndSortPayments,
  PAYMENT_CATEGORY_LABELS,
  validateProfilePhotoFile,
  type DemoPaymentRecord,
  type DemoPaymentStatus,
  type PaymentMethodCategory,
} from '../../services/payments/paymentRules';

type ProfileSectionId =
  | 'overview'
  | 'personal-info'
  | 'profile-picture'
  | 'favorites'
  | 'taste-profile'
  | 'dining-preferences'
  | 'rewards'
  | 'dining-pass'
  | 'gift-cards'
  | 'payment-methods'
  | 'payment-history'
  | 'order-history'
  | 'reservation-history'
  | 'review-history'
  | 'accessibility'
  | 'support-activity'
  | 'security'
  | 'settings';

interface SidebarSectionItem {
  id: ProfileSectionId;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}

const SIDEBAR_SECTIONS: SidebarSectionItem[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'personal-info', label: 'Personal & Contact Info', shortLabel: 'Personal Info', icon: <UserRound className="h-4 w-4" /> },
  { id: 'profile-picture', label: 'Profile Picture', shortLabel: 'Photo', icon: <ImageIcon className="h-4 w-4" /> },
  { id: 'favorites', label: 'Favorite Hotels & Venues', shortLabel: 'Favorites', icon: <Heart className="h-4 w-4" /> },
  { id: 'taste-profile', label: 'AI Taste Profile', shortLabel: 'Taste AI', icon: <Sparkles className="h-4 w-4" /> },
  { id: 'dining-preferences', label: 'Dining Preferences', shortLabel: 'Preferences', icon: <Utensils className="h-4 w-4" /> },
  { id: 'rewards', label: 'Membership & Rewards', shortLabel: 'Membership', icon: <Award className="h-4 w-4" /> },
  { id: 'dining-pass', label: 'Digital Dining Pass', shortLabel: 'Dining Pass', icon: <QrCode className="h-4 w-4" /> },
  { id: 'gift-cards', label: 'Gift Cards Studio', shortLabel: 'Gift Cards', icon: <Gift className="h-4 w-4" /> },
  { id: 'payment-methods', label: 'Payment Methods', shortLabel: 'Methods', icon: <CreditCard className="h-4 w-4" /> },
  { id: 'payment-history', label: 'Payment History', shortLabel: 'Payments', icon: <History className="h-4 w-4" /> },
  { id: 'order-history', label: 'Order History', shortLabel: 'Orders', icon: <ChefHat className="h-4 w-4" /> },
  { id: 'reservation-history', label: 'Reservation History', shortLabel: 'Reservations', icon: <Calendar className="h-4 w-4" /> },
  { id: 'review-history', label: 'Review History', shortLabel: 'Reviews', icon: <MessageSquare className="h-4 w-4" /> },
  { id: 'accessibility', label: 'Accessibility', shortLabel: 'Access', icon: <Accessibility className="h-4 w-4" /> },
  { id: 'support-activity', label: 'Support & Activity', shortLabel: 'Support', icon: <LifeBuoy className="h-4 w-4" /> },
  { id: 'security', label: 'Security and Privacy', shortLabel: 'Security', icon: <ShieldCheck className="h-4 w-4" /> },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: <Settings className="h-4 w-4" /> },
];

const DEMO_PROVIDERS_BY_TYPE: Record<
  Exclude<PaymentMethodCategory, 'other'>,
  Array<{ value: string; label: string; sampleMasked: string }>
> = {
  upi: [
    { value: 'Google Pay', label: 'Google Pay (UPI)', sampleMasked: 'diner***@okhdfcbank' },
    { value: 'PhonePe', label: 'PhonePe (UPI)', sampleMasked: 'diner***@ybl' },
    { value: 'Paytm UPI', label: 'Paytm (UPI)', sampleMasked: 'diner***@paytm' },
    { value: 'BHIM UPI', label: 'BHIM (UPI)', sampleMasked: 'diner***@upi' },
  ],
  card: [
    { value: 'Visa', label: 'Visa (Demo Masked)', sampleMasked: '•••• •••• •••• 5219' },
    { value: 'Mastercard', label: 'Mastercard (Demo Masked)', sampleMasked: '•••• •••• •••• 8842' },
    { value: 'RuPay', label: 'RuPay (Demo Masked)', sampleMasked: '•••• •••• •••• 3107' },
    { value: 'American Express', label: 'American Express (Demo Masked)', sampleMasked: '•••• •••••• •3004' },
  ],
  netbanking: [
    { value: 'HDFC Bank', label: 'HDFC Bank (Demo)', sampleMasked: 'HDFC NetBanking · Demo' },
    { value: 'ICICI Bank', label: 'ICICI Bank (Demo)', sampleMasked: 'ICICI NetBanking · Demo' },
    { value: 'State Bank of India', label: 'SBI (Demo)', sampleMasked: 'SBI NetBanking · Demo' },
    { value: 'Axis Bank', label: 'Axis Bank (Demo)', sampleMasked: 'Axis NetBanking · Demo' },
  ],
  wallet: [
    { value: 'Paytm Wallet', label: 'Paytm Wallet (Demo)', sampleMasked: '+91 98••• ••220' },
    { value: 'Amazon Pay', label: 'Amazon Pay (Demo)', sampleMasked: 'amazon***@restora.demo' },
    { value: 'PhonePe Wallet', label: 'PhonePe Wallet (Demo)', sampleMasked: '+91 98••• ••220' },
  ],
};

function getMethodIcon(type: PaymentMethodCategory) {
  switch (type) {
    case 'upi':
      return <Smartphone className="h-4 w-4" />;
    case 'card':
      return <CreditCard className="h-4 w-4" />;
    case 'netbanking':
      return <Landmark className="h-4 w-4" />;
    case 'wallet':
      return <Wallet className="h-4 w-4" />;
    default:
      return <Receipt className="h-4 w-4" />;
  }
}

export const ProfileDashboardPage: React.FC = () => {
  const { section: routeSection } = useParams<{ section?: string }>();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const { toast } = useToast();
  const {
    isAuthenticated,
    user,
    profile,
    signOut,
    sendMobileOtp,
    verifyMobileOtp,
    updateEmailAddress,
    updatePassword,
    resendConfirmation,
  } = useAuth();
  const { bookings } = useOrderTracking();
  const { availablePoints, lifetimeEarnedPoints, tierProgress } = useRestoraEcosystem();
  const {
    customer,
    savedMethods,
    giftCards,
    totalGiftCardBalanceInr,
    payments,
    updateCustomerProfile,
    updateCustomerPreferences,
    updateContactPreferences,
    updateCustomerSecurity,
    updateProfilePhoto,
    removeProfilePhoto,
    addSavedPaymentMethod,
    updateSavedPaymentMethodLabel,
    setPreferredPaymentMethod,
    removeSavedPaymentMethod,
  } = useCustomerPayments();

  const contactPrefs = customer.preferences.contactPreferences ?? DEFAULT_CONTACT_PREFERENCES;

  const resolvedInitialSection = useMemo<ProfileSectionId>(() => {
    if (routeSection && SIDEBAR_SECTIONS.some((s) => s.id === routeSection)) {
      return routeSection as ProfileSectionId;
    }
    return 'overview';
  }, [routeSection]);

  const [activeSection, setActiveSection] = useState<ProfileSectionId>(resolvedInitialSection);

  useEffect(() => {
    if (routeSection && SIDEBAR_SECTIONS.some((s) => s.id === routeSection)) {
      setActiveSection(routeSection as ProfileSectionId);
    }
  }, [routeSection]);

  // Modals
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<DemoPaymentRecord | null>(null);
  const [addMethodOpen, setAddMethodOpen] = useState(false);

  // Inline photo section state
  const inlineFileInputRef = useRef<HTMLInputElement | null>(null);
  const [inlinePreview, setInlinePreview] = useState<string | null>(customer.profileImage);
  const [inlinePhotoError, setInlinePhotoError] = useState<string | null>(null);

  // Saved India addresses & Verification / Notification Preferences state
  const [savedAddresses, setSavedAddresses] = useState<LiveUserAddressRow[]>([]);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('Tamil Nadu');
  const [addrPin, setAddrPin] = useState('');
  const [savingAddr, setSavingAddr] = useState(false);

  const [dbNotifPrefs, setDbNotifPrefs] = useState<LiveNotificationPreferences>({
    booking_updates: true,
    order_updates: true,
    payment_receipts: true,
    email_confirmations: true,
    sms_alerts: false,
    promotions: false,
  });

  // Mobile OTP Verification modal state
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [otpCountryCode, setOtpCountryCode] = useState('+91');
  const [otpNationalNumber, setOtpNationalNumber] = useState('');
  const [otpSentToE164, setOtpSentToE164] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpError, setOtpError] = useState<string | null>(null);

  // Security Email / Password change state
  const [newEmailDraft, setNewEmailDraft] = useState('');
  const [emailSaving, setEmailSaving] = useState(false);
  const [newPasswordDraft, setNewPasswordDraft] = useState('');
  const [confirmPasswordDraft, setConfirmPasswordDraft] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  const isEmailVerified = Boolean(profile?.email_verified || user?.email_confirmed_at);
  const isPhoneVerified = Boolean(profile?.phone_verified);
  const accountStatusLabel =
    profile?.account_status === 'suspended'
      ? 'Suspended'
      : isEmailVerified && isPhoneVerified
      ? 'Verified Active'
      : isEmailVerified
      ? 'Email Verified (Mobile OTP Pending)'
      : 'Pending Verification';

  const openOtpModal = () => {
    const split = splitPhoneCountryCode(customer.phone || profile?.phone || '');
    setOtpCountryCode(split.countryCode);
    setOtpNationalNumber(split.nationalNumber);
    setOtpSentToE164(null);
    setOtpCode('');
    setOtpError(null);
    setOtpModalOpen(true);
  };

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = window.setInterval(() => {
      setOtpCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [otpCooldown]);

  useEffect(() => {
    if (!user?.id) return;
    void livePlatformService.fetchUserAddresses(user.id).then(setSavedAddresses);
    void livePlatformService.fetchCustomerPreferences(user.id).then((prefs) => {
      if (prefs?.notification_preferences) {
        setDbNotifPrefs((prev) => ({ ...prev, ...prefs.notification_preferences }));
      }
    });
  }, [user?.id]);

  useEffect(() => {
    setInlinePreview(customer.profileImage);
  }, [customer.profileImage]);

  // Saved method add / rename states
  const [newMethodType, setNewMethodType] = useState<Exclude<PaymentMethodCategory, 'other'>>('upi');
  const [newMethodProvider, setNewMethodProvider] = useState('Google Pay');
  const [newMethodLabel, setNewMethodLabel] = useState('');
  const [newMethodLast4, setNewMethodLast4] = useState('4242');
  const [newMethodUpiHandle, setNewMethodUpiHandle] = useState('ananya***@okaxis');
  const [newMethodPreferred, setNewMethodPreferred] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  // Payment history filter states
  const [historyQuery, setHistoryQuery] = useState('');
  const [historyStatus, setHistoryStatus] = useState<DemoPaymentStatus | 'all'>('all');
  const [historyCategory, setHistoryCategory] = useState<PaymentMethodCategory | 'all'>('all');
  const [historySort, setHistorySort] = useState<'newest' | 'oldest' | 'amount_desc' | 'amount_asc'>(
    'newest'
  );

  const initials = useMemo(
    () =>
      customer.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join('') || 'RS',
    [customer.name]
  );

  const filteredPayments = useMemo(
    () =>
      filterAndSortPayments(payments, {
        query: historyQuery,
        status: historyStatus,
        category: historyCategory,
        sortBy: historySort,
      }),
    [historyCategory, historyQuery, historySort, historyStatus, payments]
  );

  const totalSettledInr = useMemo(
    () =>
      payments
        .filter((p) => p.status === 'paid_demo')
        .reduce((sum, p) => sum + p.amount, 0),
    [payments]
  );

  const upcomingBookingsCount = useMemo(
    () => bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending').length,
    [bookings]
  );

  const handleSelectSection = (id: ProfileSectionId) => {
    setActiveSection(id);
    navigate(id === 'overview' ? '/profile' : `/profile/${id}`, { replace: true });
  };

  const handleInlinePhotoPick = async (file: File | undefined | null) => {
    if (!file) return;
    const result = validateProfilePhotoFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (!result.valid) {
      setInlinePhotoError(result.error ?? 'Unsupported image.');
      return;
    }
    setInlinePhotoError(null);

    if (!isDemoModeEnabled() && user?.id) {
      const uploaded = await uploadUserAvatar(user.id, file);
      if (uploaded.error || !uploaded.publicUrl) {
        setInlinePhotoError(uploaded.error ?? 'Avatar upload failed.');
        toast({
          title: 'Photo upload failed',
          description: uploaded.error ?? 'Could not upload photo to Supabase Storage.',
          variant: 'error',
        });
        return;
      }
      const saveRes = await updateProfilePhoto(uploaded.publicUrl);
      if (saveRes.error) {
        setInlinePhotoError(saveRes.error);
        toast({ title: 'Could not save profile picture', description: saveRes.error, variant: 'error' });
        return;
      }
      setInlinePreview(uploaded.publicUrl);
      toast({
        title: 'Profile picture saved',
        description: 'Uploaded to Supabase Storage and synced to your profile.',
        variant: 'success',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setInlinePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddMethodSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let maskedIdentifier = '';
    if (newMethodType === 'upi') {
      const cleanHandle = newMethodUpiHandle.trim();
      maskedIdentifier = cleanHandle.includes('@') ? cleanHandle : 'diner***@okhdfcbank';
    } else if (newMethodType === 'card') {
      const digits = newMethodLast4.replace(/\D/g, '').slice(-4).padStart(4, '4');
      maskedIdentifier = `•••• •••• •••• ${digits}`;
    } else if (newMethodType === 'netbanking') {
      maskedIdentifier = `${newMethodProvider} · Demo NetBanking`;
    } else {
      maskedIdentifier = '+91 98••• ••220';
    }

    const created = addSavedPaymentMethod({
      type: newMethodType,
      provider: newMethodProvider,
      maskedIdentifier,
      displayLabel: newMethodLabel.trim() || `${newMethodProvider} (Demo)`,
      isPreferred: newMethodPreferred,
    });

    setAddMethodOpen(false);
    setNewMethodLabel('');
    setNewMethodPreferred(false);
    toast({
      title: 'Demo payment method saved',
      description: `${created.displayLabel} · ${created.maskedIdentifier}`,
      variant: 'success',
    });
  };

  const handleCopyMemberId = () => {
    void navigator.clipboard?.writeText(customer.id);
    toast({ title: 'Customer ID copied', description: customer.id, variant: 'success' });
  };

  return (
    <div
      className="pt-6 sm:pt-8 pb-24 md:pb-16 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6"
      data-testid="customer-profile-dashboard"
    >
      {/* Top Page Title Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#6F4E37] dark:text-[#E6E0F0]">
            RESTORA Connect · Diner Profile, Rewards &amp; Simulated Payments
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
            Diner Account &amp; Payment Concierge
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <CrystalSecondaryButton
            size="sm"
            leftIcon={<Edit3 className="h-3.5 w-3.5" />}
            onClick={() => setEditModalOpen(true)}
            data-testid="open-edit-profile-btn"
          >
            Edit Profile
          </CrystalSecondaryButton>
          <CrystalPrimaryButton
            size="sm"
            leftIcon={<CreditCard className="h-3.5 w-3.5" />}
            onClick={() => navigate('/checkout')}
            data-testid="profile-go-checkout-btn"
          >
            Pay a Bill (Demo)
          </CrystalPrimaryButton>
        </div>
      </div>

      {/* Mobile & Tablet Horizontal Scrollable 12-Section Glass Strip */}
      <div className="lg:hidden -mx-4 px-4 overflow-x-auto no-scrollbar">
        <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl crystal-glass-strong min-w-max">
          {SIDEBAR_SECTIONS.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSection(item.id)}
                data-profile-tab-mobile={item.id}
                className={`relative px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'crystal-mocha-surface text-white shadow-md'
                    : 'text-[#4A3323] dark:text-[#E5E4E2] hover:bg-white/60 dark:hover:bg-white/10'
                }`}
              >
                {item.icon}
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Layout: Sticky Animated Sidebar + Content Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Animated 12-Section Liquid Glass Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-3 sticky top-24">
          <GlassCard variant="strong" className="p-3 space-y-2">
            {/* Compact Identity Preview in Sidebar */}
            <div className="p-3 rounded-2xl bg-gradient-to-br from-white/75 via-[#E6E0F0]/55 to-[#E5E4E2]/45 dark:from-white/8 dark:via-[#6F4E37]/20 dark:to-white/5 border border-[#6F4E37]/14 dark:border-white/12 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPhotoModalOpen(true)}
                aria-label="Change profile photo"
                className="relative h-11 w-11 rounded-full overflow-hidden shrink-0 border border-[#6F4E37]/30 bg-gradient-to-br from-[#6F4E37] to-[#4A3323] flex items-center justify-center text-white font-extrabold text-xs cursor-pointer group"
              >
                {customer.profileImage ? (
                  <img
                    src={customer.profileImage}
                    alt={customer.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span>{initials}</span>
                )}
                <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Camera className="h-3.5 w-3.5 text-white" />
                </span>
              </button>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                  {customer.name}
                </p>
                <p className="text-[11px] font-semibold text-[#6F4E37] dark:text-[#E6E0F0] truncate">
                  {customer.membershipTier} Member · {availablePoints.toLocaleString('en-IN')} pts
                </p>
              </div>
            </div>

            <nav aria-label="Profile dashboard sections" className="space-y-0.5 pt-1">
              {SIDEBAR_SECTIONS.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectSection(item.id)}
                    data-profile-section={item.id}
                    aria-current={active ? 'page' : undefined}
                    className={`relative w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer text-left ${
                      active
                        ? 'text-white'
                        : 'text-[#4A3323] dark:text-[#E5E4E2] hover:bg-white/55 dark:hover:bg-white/8'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="profile-sidebar-lens"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0.01 }
                            : { type: 'spring', stiffness: 380, damping: 30 }
                        }
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#6F4E37] via-[#5E412D] to-[#4A3323] border border-[#E6E0F0]/35 shadow-[0_10px_22px_-8px_rgba(111,78,55,0.58),inset_0_1px_0_rgba(255,255,255,0.3)]"
                      />
                    )}
                    <span
                      className={`relative z-10 shrink-0 ${
                        active ? 'text-[#E6E0F0]' : 'text-[#6F4E37] dark:text-[#E6E0F0]/80'
                      }`}
                    >
                      {item.icon}
                    </span>
                    <span className="relative z-10 truncate">{item.label}</span>
                    {item.id === 'payment-history' && (
                      <span
                        className={`relative z-10 ml-auto text-[10px] font-extrabold px-2 py-0.5 rounded-full tabular-nums ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-[#E6E0F0]/80 dark:bg-white/10 text-[#4A3323] dark:text-[#E6E0F0]'
                        }`}
                      >
                        {payments.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </GlassCard>
        </aside>

        {/* Right Active Section Workspace */}
        <section className="lg:col-span-9 xl:col-span-9 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              {/* ========================================================= */}
              {/* 1. OVERVIEW                                               */}
              {/* ========================================================= */}
              {activeSection === 'overview' && (
                <>
                  {/* Account Overview Hero Card */}
                  <GlassCard variant="strong" className="p-6 sm:p-7 relative overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-[#E6E0F0]/55 dark:bg-[#6F4E37]/25 blur-3xl"
                    />
                    <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                        {/* Circular Avatar with Quick Camera Overlay */}
                        <div className="relative shrink-0 self-start">
                          <div className="h-24 w-24 rounded-full overflow-hidden border-2 border-[#6F4E37]/30 dark:border-[#E6E0F0]/40 shadow-xl bg-gradient-to-br from-[#6F4E37] to-[#3B281B] flex items-center justify-center">
                            {customer.profileImage ? (
                              <img
                                src={customer.profileImage}
                                alt={`${customer.name} profile`}
                                className="h-full w-full object-cover"
                                data-testid="profile-hero-avatar-img"
                              />
                            ) : (
                              <span
                                className="text-2xl font-extrabold text-white tracking-wide"
                                data-testid="profile-hero-avatar-monogram"
                              >
                                {initials}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setPhotoModalOpen(true)}
                            aria-label="Update profile photo"
                            className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full crystal-mocha-surface text-white border-2 border-white dark:border-[#241B16] flex items-center justify-center shadow-md cursor-pointer hover:scale-105 transition-transform"
                          >
                            <Camera className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Diner Identity Metadata */}
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-[#6F4E37] to-[#4A3323] text-white text-[11px] font-bold">
                              <Sparkles className="h-3 w-3 text-[#E6E0F0]" />
                              {customer.membershipTier} Tier
                            </span>
                            <button
                              type="button"
                              onClick={handleCopyMemberId}
                              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#E6E0F0]/80 dark:bg-white/10 text-[11px] font-mono font-bold text-[#4A3323] dark:text-[#E6E0F0] cursor-pointer hover:bg-[#E6E0F0]"
                            >
                              <span>{customer.id}</span>
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>

                          <h2
                            className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]"
                            data-testid="profile-hero-name"
                          >
                            {customer.name}
                          </h2>
                          <p className="text-xs text-[var(--role-text-muted)] flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span>{customer.email}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {customer.location}
                            </span>
                            <span>·</span>
                            <span>Member since {customer.joinedDate}</span>
                          </p>
                        </div>
                      </div>

                      {/* Photo Quick Actions */}
                      <div className="flex flex-wrap sm:flex-col items-start sm:items-end gap-2">
                        <CrystalSecondaryButton
                          size="sm"
                          leftIcon={<Camera className="h-3.5 w-3.5" />}
                          onClick={() => setPhotoModalOpen(true)}
                          data-testid="change-photo-btn"
                        >
                          Change Photo
                        </CrystalSecondaryButton>
                        {customer.profileImage && (
                          <button
                            type="button"
                            onClick={() => {
                              removeProfilePhoto();
                              toast({ title: 'Profile photo removed', variant: 'info' });
                            }}
                            data-testid="remove-photo-btn"
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#9E3A33] dark:text-[#F4A6A0] hover:underline px-1 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remove Photo</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </GlassCard>

                  {/* 4 Key Metrics Row */}
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                    <GlassCard variant="lavender" className="p-4 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                        Reward Points
                      </p>
                      <p className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                        {availablePoints.toLocaleString('en-IN')}
                      </p>
                      <p className="text-[11px] text-[var(--role-text-muted)]">
                        Worth {formatINR(Math.floor(availablePoints * 0.5))} in Checkout
                      </p>
                    </GlassCard>

                    <GlassCard variant="strong" className="p-4 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                        Gift Card Balance
                      </p>
                      <p className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                        {formatINR(totalGiftCardBalanceInr)}
                      </p>
                      <p className="text-[11px] text-[var(--role-text-muted)]">
                        {giftCards.length} active RESTORA cards
                      </p>
                    </GlassCard>

                    <GlassCard variant="strong" className="p-4 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                        {isDemoModeEnabled() ? 'Demo Payments' : 'Recorded Payments'}
                      </p>
                      <p className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                        {formatINR(totalSettledInr)}
                      </p>
                      <p className="text-[11px] text-[var(--role-text-muted)]">
                        {payments.length} recorded transactions
                      </p>
                    </GlassCard>

                    <GlassCard variant="strong" className="p-4 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                        Active Bookings
                      </p>
                      <p className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                        {upcomingBookingsCount}
                      </p>
                      <p className="text-[11px] text-[var(--role-text-muted)]">
                        {savedMethods.length}{' '}
                        {isDemoModeEnabled() ? 'saved demo methods' : 'saved payment methods'}
                      </p>
                    </GlassCard>
                  </div>

                  {/* Editorial Member Privileges Promotional Strip */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      {
                        label: 'Membership Rewards',
                        title: 'Horizon Suite Invitations',
                        asset: LUXURY_HOTEL_MEDIA.panoramic_luxury_suite,
                        to: '/rewards',
                      },
                      {
                        label: 'Seasonal Offers',
                        title: 'Botanical Courtyard Tables',
                        asset: LUXURY_HOTEL_MEDIA.botanical_garden_dining,
                        to: '/offers',
                      },
                      {
                        label: 'Private Celebrations',
                        title: 'Patisserie & Elixir Pairings',
                        asset: CULINARY_MEDIA.artisan_dessert_cocktail,
                        to: '/private-dining',
                      },
                    ].map((card) => (
                      <Link
                        key={card.title}
                        to={card.to}
                        className="group relative overflow-hidden rounded-2xl border border-[#6F4E37]/15 shadow-sm block"
                      >
                        <LuxuryPicture
                          src={card.asset.src}
                          alt={card.asset.alt}
                          aspectRatio="16/9"
                          sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 100vw"
                          fallbackGradient={card.asset.fallbackGradient}
                          scrim="bottom"
                          imgClassName="transition-transform duration-700 group-hover:scale-105"
                        >
                          <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
                            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#EAD6BE]">
                              {card.label}
                            </p>
                            <p className="font-serif text-sm font-semibold mt-0.5">{card.title}</p>
                          </div>
                        </LuxuryPicture>
                      </Link>
                    ))}
                  </div>

                  {/* Personal Information + Recent Transactions Split */}
                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
                    <GlassCard variant="strong" className="xl:col-span-5 p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                          Personal Information
                        </h3>
                        <button
                          type="button"
                          onClick={() => setEditModalOpen(true)}
                          className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                        >
                          Edit →
                        </button>
                      </div>
                      <dl className="space-y-2.5 text-xs">
                        <div className="flex justify-between gap-3 py-1.5 border-b border-[#6F4E37]/10 dark:border-white/10">
                          <dt className="text-[var(--role-text-muted)]">Registered Email</dt>
                          <dd className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] flex items-center gap-1.5 truncate">
                            <span className="truncate">{customer.email || '—'}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                isEmailVerified
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {isEmailVerified ? 'Verified' : 'Unverified'}
                            </span>
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3 py-1.5 border-b border-[#6F4E37]/10 dark:border-white/10">
                          <dt className="text-[var(--role-text-muted)]">Mobile Number</dt>
                          <dd className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums flex items-center gap-1.5">
                            <span>{customer.phone || 'Not added yet'}</span>
                            {isPhoneVerified ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                                OTP Verified
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={openOtpModal}
                                className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#6F4E37] text-white hover:opacity-90 cursor-pointer"
                              >
                                Verify OTP
                              </button>
                            )}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3 py-1.5 border-b border-[#6F4E37]/10 dark:border-white/10">
                          <dt className="text-[var(--role-text-muted)]">Account Status</dt>
                          <dd className="font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                            {accountStatusLabel}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3 py-1.5 border-b border-[#6F4E37]/10 dark:border-white/10">
                          <dt className="text-[var(--role-text-muted)]">Account Created</dt>
                          <dd className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                            {customer.joinedDate || '—'}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3 py-1.5 border-b border-[#6F4E37]/10 dark:border-white/10">
                          <dt className="text-[var(--role-text-muted)]">Date of Birth</dt>
                          <dd className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                            {customer.dateOfBirth}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3 py-1.5 border-b border-[#6F4E37]/10 dark:border-white/10">
                          <dt className="text-[var(--role-text-muted)]">Location</dt>
                          <dd className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] text-right">
                            {customer.location}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-3 py-1.5 border-b border-[#6F4E37]/10 dark:border-white/10">
                          <dt className="text-[var(--role-text-muted)]">Favourite Cuisine</dt>
                          <dd className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] text-right">
                            {customer.favouriteCuisine}
                          </dd>
                        </div>
                        <div className="pt-1">
                          <dt className="text-[var(--role-text-muted)] mb-1.5">Dietary Profile</dt>
                          <dd className="flex flex-wrap gap-1.5">
                            {customer.dietaryPreferences.map((pref) => (
                              <span
                                key={pref}
                                className="px-2.5 py-0.5 rounded-lg bg-[#E6E0F0]/75 dark:bg-white/10 text-[11px] font-semibold text-[#4A3323] dark:text-[#E6E0F0]"
                              >
                                {pref}
                              </span>
                            ))}
                          </dd>
                        </div>
                      </dl>
                    </GlassCard>

                    <GlassCard variant="strong" className="xl:col-span-7 p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                            Recent Payments (Demo)
                          </h3>
                          <p className="text-xs text-[var(--role-text-muted)]">
                            Synced live with RESTORA Checkout, Owner &amp; Staff Billing
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectSection('payment-history')}
                          className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                        >
                          View All →
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        {payments.slice(0, 4).map((p) => (
                          <div
                            key={p.id}
                            className="p-3.5 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                                {p.restaurantName}
                              </p>
                              <p className="text-[11px] text-[var(--role-text-muted)] font-mono truncate">
                                {p.demoTransactionReference} · {p.provider}
                              </p>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <PaymentStatusBadge status={p.status} />
                              <span className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                                {formatINR(p.amount)}
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedReceipt(p)}
                                className="px-2.5 py-1 rounded-xl bg-[#E6E0F0]/75 dark:bg-white/10 text-[11px] font-bold text-[#4A3323] dark:text-[#E6E0F0] hover:bg-[#E6E0F0] cursor-pointer"
                              >
                                Receipt
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </GlassCard>
                  </div>
                </>
              )}

              {/* ========================================================= */}
              {/* 2. PERSONAL INFORMATION                                   */}
              {/* ========================================================= */}
              {activeSection === 'personal-info' && (
                <GlassCard variant="strong" className="p-6 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        Personal Information
                      </h2>
                      <p className="text-xs text-[var(--role-text-muted)]">
                        Used to pre-fill RESTORA reservations, receipts, and concierge invitations.
                      </p>
                    </div>
                    <CrystalPrimaryButton
                      size="sm"
                      leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                      onClick={() => setEditModalOpen(true)}
                    >
                      Edit Details
                    </CrystalPrimaryButton>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { label: 'Full Name', value: customer.name },
                      { label: 'Customer ID', value: customer.id, mono: true },
                      {
                        label: 'Email Verification Status',
                        value: `${customer.email || '—'} · ${isEmailVerified ? 'Verified' : 'Pending Verification'}`,
                      },
                      {
                        label: 'Mobile Verification Status',
                        value: `${customer.phone || 'Not set'} · ${isPhoneVerified ? 'OTP Verified' : 'Unverified'}`,
                      },
                      { label: 'Account Status', value: accountStatusLabel },
                      { label: 'Location', value: customer.location },
                      { label: 'Favourite Cuisine', value: customer.favouriteCuisine },
                      { label: 'Member Since', value: customer.joinedDate },
                    ].map((field) => (
                      <div
                        key={field.label}
                        className="p-4 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10"
                      >
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
                          {field.label}
                        </p>
                        <p
                          className={`text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-1 ${
                            field.mono ? 'font-mono' : ''
                          }`}
                        >
                          {field.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {!isPhoneVerified && (
                      <CrystalPrimaryButton size="sm" onClick={openOtpModal}>
                        Verify Indian Mobile (+91) via OTP
                      </CrystalPrimaryButton>
                    )}
                    {isPhoneVerified && (
                      <CrystalSecondaryButton size="sm" onClick={openOtpModal}>
                        Change Verified Mobile Number
                      </CrystalSecondaryButton>
                    )}
                    {!isEmailVerified && customer.email && (
                      <CrystalSecondaryButton
                        size="sm"
                        onClick={async () => {
                          const res = await resendConfirmation(customer.email);
                          toast({
                            title: res.error ? 'Could not resend' : 'Verification email dispatched',
                            description: res.error ?? `Check ${customer.email} for confirmation instructions.`,
                            variant: res.error ? 'error' : 'success',
                          });
                        }}
                      >
                        Resend Email Verification Link
                      </CrystalSecondaryButton>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                      Dietary Preferences
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {customer.dietaryPreferences.length > 0 ? (
                        customer.dietaryPreferences.map((pref) => (
                          <span
                            key={pref}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-white/85 dark:bg-white/10 text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0]"
                          >
                            <Check className="h-3 w-3 text-[#6F4E37] dark:text-[#E6E0F0]" />
                            {pref}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[var(--role-text-muted)]">
                          No specific dietary preferences selected.
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Saved India Addresses (Supabase `user_addresses`) */}
                  <div className="pt-4 border-t border-[#6F4E37]/12 dark:border-white/10 space-y-4">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        Saved Indian Addresses
                      </h3>
                      <p className="text-xs text-[var(--role-text-muted)]">
                        Validated with 6-digit Indian PIN codes and persisted in Supabase.
                      </p>
                    </div>
                    {savedAddresses.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {savedAddresses.map((addr) => (
                          <div
                            key={addr.id}
                            className="p-3.5 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12 flex items-start justify-between gap-2 text-xs"
                          >
                            <div className="space-y-0.5">
                              <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                                {addr.label} {addr.is_default ? '· Default' : ''}
                              </p>
                              <p className="text-[var(--role-text-muted)]">{addr.address_line1}</p>
                              <p className="text-[var(--role-text-muted)]">
                                {addr.city}, {addr.state} — {addr.pin_code}
                              </p>
                            </div>
                            <button
                              type="button"
                              aria-label={`Delete ${addr.label}`}
                              onClick={async () => {
                                const del = await livePlatformService.deleteUserAddress(addr.id);
                                if (!del.error) {
                                  setSavedAddresses((prev) => prev.filter((x) => x.id !== addr.id));
                                  toast({ title: 'Address deleted', variant: 'info' });
                                }
                              }}
                              className="text-[#9E3A33] hover:underline font-bold cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!user?.id) {
                          toast({
                            title: 'Sign in required',
                            description: 'Sign in with a customer account to save addresses in Supabase.',
                            variant: 'info',
                          });
                          return;
                        }
                        if (!addrLine1.trim() || !addrCity.trim() || !isValidIndianPinCode(addrPin)) {
                          toast({
                            title: 'Invalid address fields',
                            description: 'Enter street line, city, and a valid 6-digit Indian PIN code.',
                            variant: 'error',
                          });
                          return;
                        }
                        setSavingAddr(true);
                        const res = await livePlatformService.saveUserAddress(user.id, {
                          label: addrLabel.trim() || 'Home',
                          address_line1: addrLine1.trim(),
                          address_line2: null,
                          locality: null,
                          city: addrCity.trim(),
                          district: null,
                          state: addrState.trim() || 'India',
                          pin_code: addrPin.trim(),
                          is_default: savedAddresses.length === 0,
                        });
                        setSavingAddr(false);
                        if (res.error) {
                          toast({ title: 'Could not save address', description: res.error, variant: 'error' });
                          return;
                        }
                        const refreshed = await livePlatformService.fetchUserAddresses(user.id);
                        setSavedAddresses(refreshed);
                        setAddrLine1('');
                        setAddrCity('');
                        setAddrPin('');
                        toast({ title: 'Address saved to Supabase', variant: 'success' });
                      }}
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end"
                    >
                      <GlassInput
                        label="Label"
                        value={addrLabel}
                        onChange={(e) => setAddrLabel(e.target.value)}
                        placeholder="Home / Work"
                      />
                      <GlassInput
                        label="Street Address"
                        value={addrLine1}
                        onChange={(e) => setAddrLine1(e.target.value)}
                        placeholder="14 Cathedral Road"
                      />
                      <GlassInput
                        label="City"
                        value={addrCity}
                        onChange={(e) => setAddrCity(e.target.value)}
                        placeholder="Chennai"
                      />
                      <GlassInput
                        label="PIN Code (6 digits)"
                        value={addrPin}
                        onChange={(e) => setAddrPin(e.target.value)}
                        placeholder="600004"
                      />
                      <CrystalPrimaryButton type="submit" size="sm" isLoading={savingAddr}>
                        Save Address
                      </CrystalPrimaryButton>
                    </form>
                  </div>

                  {/* Contact Preferences */}
                  <div
                    className="pt-4 border-t border-[#6F4E37]/12 dark:border-white/10 space-y-4"
                    data-testid="profile-contact-preferences"
                  >
                    <div>
                      <h3 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        Contact Preferences
                      </h3>
                      <p className="text-xs text-[var(--role-text-muted)]">
                        Choose how RESTORA sends booking confirmations, table-ready alerts, and concierge updates.
                      </p>
                    </div>

                    <LiquidGlassRadio
                      label="Preferred Concierge Channel"
                      value={contactPrefs.preferredChannel}
                      onChange={(val) => {
                        updateContactPreferences({
                          preferredChannel: val as 'email' | 'sms' | 'whatsapp' | 'in_app',
                        });
                        toast({ title: 'Preferred contact channel updated', variant: 'success' });
                      }}
                      options={[
                        {
                          value: 'whatsapp',
                          label: 'WhatsApp Concierge',
                          description: 'Instant reservation confirmations & 3D seat summaries',
                        },
                        {
                          value: 'email',
                          label: 'Email Receipts & Invitations',
                          description: 'Detailed itineraries, invoices & chef previews',
                        },
                        {
                          value: 'sms',
                          label: 'SMS Table Alerts',
                          description: 'Quick table-ready and waitlist position alerts',
                        },
                        {
                          value: 'in_app',
                          label: 'In-App Notifications Only',
                          description: 'Keep all updates inside your RESTORA workspace',
                        },
                      ]}
                    />

                    <div className="space-y-3">
                      {(
                        [
                          {
                            key: 'booking_updates',
                            label: 'Reservation & Status Updates',
                            description: 'In-app real-time updates for confirmations, reminders, and changes.',
                          },
                          {
                            key: 'order_updates',
                            label: 'Live Kitchen & Order Alerts',
                            description: 'Get notified when kitchen preparation starts or order is ready.',
                          },
                          {
                            key: 'email_confirmations',
                            label: 'Booking Confirmation Emails',
                            description: 'Receive confirmation itineraries with Google Maps links by email.',
                          },
                          {
                            key: 'payment_receipts',
                            label: 'Payment & Refund Receipts',
                            description: 'Audit-logged payment and refund notifications in your inbox.',
                          },
                          {
                            key: 'sms_alerts',
                            label: 'SMS Table-Ready Alerts',
                            description: 'Alert via verified mobile number when SMS provider is active.',
                          },
                          {
                            key: 'promotions',
                            label: 'Hotel Announcements & Culinary Offers',
                            description: 'Receive curated invitations matching your dining profile.',
                          },
                        ] as const
                      ).map((item) => (
                        <LiquidGlassSwitch
                          key={item.key}
                          checked={dbNotifPrefs[item.key]}
                          onChange={async (checked) => {
                            const nextPrefs: LiveNotificationPreferences = {
                              ...dbNotifPrefs,
                              [item.key]: checked,
                            };
                            setDbNotifPrefs(nextPrefs);
                            if (item.key === 'email_confirmations') {
                              updateContactPreferences({ emailBookingUpdates: checked });
                            } else if (item.key === 'sms_alerts') {
                              updateContactPreferences({ smsTableAlerts: checked });
                            } else if (item.key === 'promotions') {
                              updateContactPreferences({ offerNotifications: checked });
                            }
                            if (user?.id) {
                              const res = await livePlatformService.saveNotificationPreferences(
                                user.id,
                                nextPrefs
                              );
                              if (res.error) {
                                toast({
                                  title: 'Could not save preference',
                                  description: res.error,
                                  variant: 'error',
                                });
                              } else {
                                toast({ title: 'Notification preference saved', variant: 'success' });
                              }
                            }
                          }}
                          label={item.label}
                          description={item.description}
                        />
                      ))}
                    </div>
                  </div>
                </GlassCard>
              )}

              {/* ========================================================= */}
              {/* 2B. FAVORITE HOTELS & RESTAURANTS                         */}
              {/* ========================================================= */}
              {activeSection === 'favorites' && <CustomerFavoritesPanel />}

              {/* ========================================================= */}
              {/* 3. PROFILE PICTURE MANAGEMENT                             */}
              {/* ========================================================= */}
              {activeSection === 'profile-picture' && (
                <GlassCard variant="strong" className="p-6 space-y-6">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      Profile Picture
                    </h2>
                    <p className="text-xs text-[var(--role-text-muted)]">
                      Upload a JPEG, PNG, or WebP photo (max 5 MB). Saved locally and displayed in
                      your RESTORA navigation bar and Digital Dining Pass.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                    <div className="md:col-span-4 flex flex-col items-center gap-3">
                      <div className="h-36 w-36 rounded-full overflow-hidden border-2 border-[#6F4E37]/30 dark:border-[#E6E0F0]/35 shadow-xl bg-gradient-to-br from-[#6F4E37] to-[#3B281B] flex items-center justify-center">
                        {inlinePreview ? (
                          <img
                            src={inlinePreview}
                            alt="Profile avatar preview"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-3xl font-extrabold text-white">{initials}</span>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-[var(--role-text-muted)]">
                        {inlinePreview ? 'Live circular preview' : 'Default RESTORA monogram'}
                      </span>
                    </div>

                    <div className="md:col-span-8 space-y-4">
                      <div className="rounded-2xl border-2 border-dashed border-[#6F4E37]/25 dark:border-white/20 bg-white/55 dark:bg-white/5 p-6 text-center space-y-3">
                        <input
                          ref={inlineFileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handleInlinePhotoPick(e.target.files?.[0])}
                          className="hidden"
                          data-testid="inline-photo-file-input"
                        />
                        <Upload className="h-7 w-7 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
                        <div>
                          <p className="text-sm font-bold text-[#2C1E15] dark:text-[#F4F1F8]">
                            Select a photo from your device
                          </p>
                          <p className="text-xs text-[var(--role-text-muted)] mt-0.5">
                            JPEG, PNG, WebP · Maximum 5 MB · Saved securely to Supabase Storage
                          </p>
                        </div>
                        <div className="flex flex-wrap justify-center gap-2">
                          <CrystalSecondaryButton
                            size="sm"
                            leftIcon={<Camera className="h-3.5 w-3.5" />}
                            onClick={() => inlineFileInputRef.current?.click()}
                          >
                            Upload Photo
                          </CrystalSecondaryButton>
                          <CrystalSecondaryButton
                            size="sm"
                            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                            onClick={() => {
                              setInlinePreview(null);
                              setInlinePhotoError(null);
                            }}
                          >
                            Restore Default Avatar
                          </CrystalSecondaryButton>
                        </div>
                      </div>

                      {inlinePhotoError && (
                        <div
                          role="alert"
                          className="rounded-xl px-4 py-2.5 bg-[#9E3A33]/12 border border-[#9E3A33]/30 text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0]"
                        >
                          {inlinePhotoError}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2.5">
                        <CrystalPrimaryButton
                          size="sm"
                          leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                          onClick={async () => {
                            if (inlinePreview) {
                              const res = await updateProfilePhoto(inlinePreview);
                              if (res.error) {
                                toast({ title: 'Update failed', description: res.error, variant: 'error' });
                                return;
                              }
                              toast({
                                title: 'Profile picture updated',
                                description: 'Synced to your RESTORA account and Dining Pass.',
                                variant: 'success',
                              });
                            } else {
                              await removeProfilePhoto();
                              toast({
                                title: 'Restored default RESTORA avatar',
                                variant: 'info',
                              });
                            }
                          }}
                        >
                          Save Photo
                        </CrystalPrimaryButton>
                        {customer.profileImage && (
                          <CrystalSecondaryButton
                            size="sm"
                            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                            onClick={() => {
                              removeProfilePhoto();
                              setInlinePreview(null);
                              toast({ title: 'Profile photo removed', variant: 'info' });
                            }}
                          >
                            Remove Photo
                          </CrystalSecondaryButton>
                        )}
                      </div>
                    </div>
                  </div>
                </GlassCard>
              )}

              {/* ========================================================= */}
              {/* 4. DINING PREFERENCES                                     */}
              {/* ========================================================= */}
              {activeSection === 'dining-preferences' && (
                <GlassCard variant="strong" className="p-6 space-y-6">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      Dining Preferences
                    </h2>
                    <p className="text-xs text-[var(--role-text-muted)]">
                      Tailor seating recommendations, menu highlights, and reservation alerts.
                    </p>
                  </div>

                  <LiquidGlassRadio
                    label="Preferred Seating Atmosphere"
                    value={customer.preferences.seatingAtmosphere}
                    onChange={(val) => {
                      updateCustomerPreferences({
                        seatingAtmosphere: val as 'rooftop' | 'courtyard' | 'ac_hall',
                      });
                      toast({ title: 'Seating atmosphere preference saved', variant: 'success' });
                    }}
                    options={[
                      {
                        value: 'rooftop',
                        label: 'Lakefront & Rooftop Terrace',
                        description: 'Open-air sunset views and breeze tables',
                      },
                      {
                        value: 'courtyard',
                        label: 'Heritage Courtyard',
                        description: 'Lantern-lit stonework and acoustic dining',
                      },
                      {
                        value: 'ac_hall',
                        label: 'Signature AC Dining Hall',
                        description: 'Climate-controlled plush indoor seating',
                      },
                    ]}
                  />

                  <div className="space-y-3 pt-2 border-t border-[#6F4E37]/12 dark:border-white/10">
                    <LiquidGlassSwitch
                      checked={customer.preferences.highlightVegetarian}
                      onChange={(checked) =>
                        updateCustomerPreferences({ highlightVegetarian: checked })
                      }
                      label="Highlight Vegetarian & Jain Dishes"
                      description="Prioritize plant-forward chef specials in digital menus."
                    />
                    <LiquidGlassSwitch
                      checked={customer.preferences.chefTastingInvites}
                      onChange={(checked) =>
                        updateCustomerPreferences({ chefTastingInvites: checked })
                      }
                      label="Chef’s Table & Tasting Invitations"
                      description="Receive early access to seasonal tasting menus."
                    />
                    <LiquidGlassSwitch
                      checked={customer.preferences.tableReadyAlerts}
                      onChange={(checked) =>
                        updateCustomerPreferences({ tableReadyAlerts: checked })
                      }
                      label="Instant Table-Ready & Order Progress Alerts"
                      description="Show real-time dining updates in your notification center."
                    />
                    <LiquidGlassSwitch
                      checked={customer.preferences.seasonalOffers}
                      onChange={(checked) =>
                        updateCustomerPreferences({ seasonalOffers: checked })
                      }
                      label="Curated Dining Privileges & Offers"
                      description="Notify me about partner restaurant privileges and festive specials."
                    />
                  </div>
                </GlassCard>
              )}

              {/* ========================================================= */}
              {/* 5. MEMBERSHIP & REWARDS (5-TIER ECOSYSTEM)                */}
              {/* ========================================================= */}
              {activeSection === 'rewards' && (
                <MembershipAndRewardsPanel
                  customerName={customer.name}
                  customerId={customer.id}
                  compact
                />
              )}

              {/* ========================================================= */}
              {/* 6. DIGITAL DINING PASS                                    */}
              {/* ========================================================= */}
              {activeSection === 'dining-pass' && (
                <DigitalDiningPassCard
                  customerName={customer.name}
                  customerId={customer.id}
                  profileImage={customer.profileImage}
                  membershipTier={customer.membershipTier}
                  availablePoints={availablePoints}
                  lifetimeEarnedPoints={lifetimeEarnedPoints}
                  joinedDate={customer.joinedDate}
                />
              )}

              {/* ========================================================= */}
              {/* 7. SAVED PAYMENT METHODS                                  */}
              {/* ========================================================= */}
              {activeSection === 'payment-methods' && (
                <GlassCard variant="strong" className="p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        Saved Payment Methods
                      </h2>
                      <p className="text-xs text-[var(--role-text-muted)]">
                        Masked demonstration instruments only. RESTORA never collects or stores real
                        card numbers, CVVs, or UPI PINs.
                      </p>
                    </div>
                    <CrystalPrimaryButton
                      size="sm"
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                      onClick={() => setAddMethodOpen(true)}
                      data-testid="add-payment-method-btn"
                    >
                      Add Demo Method
                    </CrystalPrimaryButton>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {savedMethods.map((method) => {
                      const isEditing = renamingId === method.id;
                      return (
                        <div
                          key={method.id}
                          className={`p-4 rounded-2xl border transition-all space-y-3 ${
                            method.isPreferred
                              ? 'bg-gradient-to-br from-[#6F4E37]/12 via-[#E6E0F0]/55 to-white/85 dark:from-[#6F4E37]/30 dark:via-white/8 dark:to-white/5 border-[#6F4E37]/40 dark:border-[#E6E0F0]/35 shadow-md'
                              : 'bg-white/70 dark:bg-white/6 border-[#6F4E37]/14 dark:border-white/12'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="h-10 w-10 rounded-xl bg-[#6F4E37]/12 dark:bg-white/12 text-[#6F4E37] dark:text-[#E6E0F0] flex items-center justify-center shrink-0">
                                {getMethodIcon(method.type)}
                              </div>
                              <div className="min-w-0">
                                {isEditing ? (
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      value={renameDraft}
                                      onChange={(e) => setRenameDraft(e.target.value)}
                                      className="h-8 px-2.5 rounded-lg bg-white dark:bg-[#1E1714] border border-[#6F4E37]/30 text-xs font-bold w-40"
                                      aria-label="Rename payment label"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        updateSavedPaymentMethodLabel(method.id, renameDraft);
                                        setRenamingId(null);
                                        toast({ title: 'Method label updated', variant: 'success' });
                                      }}
                                      className="h-8 px-2.5 rounded-lg crystal-mocha-surface text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      Save
                                    </button>
                                  </div>
                                ) : (
                                  <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] truncate">
                                    {method.displayLabel}
                                  </p>
                                )}
                                <p className="text-xs text-[var(--role-text-muted)] font-mono truncate">
                                  {method.provider} · {method.maskedIdentifier}
                                </p>
                              </div>
                            </div>

                            {method.isPreferred && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#6F4E37] text-white text-[10px] font-extrabold shrink-0">
                                <Star className="h-3 w-3 fill-current" />
                                Preferred
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#6F4E37]/10 dark:border-white/10 text-xs">
                            <div className="flex items-center gap-3">
                              {!method.isPreferred && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPreferredPaymentMethod(method.id);
                                    toast({
                                      title: `${method.displayLabel} set as preferred`,
                                      variant: 'success',
                                    });
                                  }}
                                  className="font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                                >
                                  Set Preferred
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingId(method.id);
                                  setRenameDraft(method.displayLabel);
                                }}
                                className="inline-flex items-center gap-1 font-semibold text-[var(--role-text-muted)] hover:text-[#2C1E15] dark:hover:text-white cursor-pointer"
                              >
                                <Pencil className="h-3 w-3" />
                                <span>Rename</span>
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                removeSavedPaymentMethod(method.id);
                                toast({ title: 'Demo method removed', variant: 'info' });
                              }}
                              className="inline-flex items-center gap-1 font-semibold text-[#9E3A33] dark:text-[#F4A6A0] hover:underline cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </GlassCard>
              )}

              {/* ========================================================= */}
              {/* 8. PAYMENT HISTORY                                        */}
              {/* ========================================================= */}
              {activeSection === 'payment-history' && (
                <GlassCard variant="strong" className="p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        Payment History
                      </h2>
                      <p className="text-xs text-[var(--role-text-muted)]">
                        Showing {filteredPayments.length} of {payments.length} simulated dining
                        transactions.
                      </p>
                    </div>
                    <CrystalPrimaryButton
                      size="sm"
                      leftIcon={<CreditCard className="h-3.5 w-3.5" />}
                      onClick={() => navigate('/checkout')}
                    >
                      New Demo Checkout
                    </CrystalPrimaryButton>
                  </div>

                  {/* Search, Status Filter, Category Filter, Sort */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                    <GlassInput
                      aria-label="Search payment history"
                      placeholder="Search ref, venue, order..."
                      value={historyQuery}
                      onChange={(e) => setHistoryQuery(e.target.value)}
                      leftIcon={<Search className="h-4 w-4" />}
                    />
                    <LiquidGlassSelect
                      ariaLabel="Filter by payment status"
                      value={historyStatus}
                      onChange={(v) => setHistoryStatus(v as DemoPaymentStatus | 'all')}
                      options={[
                        { value: 'all', label: 'All Statuses' },
                        { value: 'paid_demo', label: 'Paid (Demo)' },
                        { value: 'pending', label: 'Pending' },
                        { value: 'partially_paid_demo', label: 'Partially Paid (Demo)' },
                        { value: 'refunded_demo', label: 'Refunded (Demo)' },
                        { value: 'failed_demo', label: 'Failed (Demo)' },
                      ]}
                    />
                    <LiquidGlassSelect
                      ariaLabel="Filter by payment category"
                      value={historyCategory}
                      onChange={(v) => setHistoryCategory(v as PaymentMethodCategory | 'all')}
                      options={[
                        { value: 'all', label: 'All Categories' },
                        { value: 'upi', label: 'UPI' },
                        { value: 'card', label: 'Cards' },
                        { value: 'netbanking', label: 'Net Banking' },
                        { value: 'wallet', label: 'Wallets' },
                        { value: 'other', label: 'Cash, Gift Cards & Rewards' },
                      ]}
                    />
                    <LiquidGlassSelect
                      ariaLabel="Sort payments"
                      value={historySort}
                      onChange={(v) =>
                        setHistorySort(v as 'newest' | 'oldest' | 'amount_desc' | 'amount_asc')
                      }
                      options={[
                        { value: 'newest', label: 'Newest First' },
                        { value: 'oldest', label: 'Oldest First' },
                        { value: 'amount_desc', label: 'Amount: High to Low' },
                        { value: 'amount_asc', label: 'Amount: Low to High' },
                      ]}
                    />
                  </div>

                  {filteredPayments.length === 0 ? (
                    <div className="p-10 rounded-2xl bg-[#E6E0F0]/50 dark:bg-white/5 text-center space-y-2">
                      <SlidersHorizontal className="h-7 w-7 text-[#6F4E37] dark:text-[#E6E0F0] mx-auto" />
                      <p className="text-sm font-bold">No transactions match these filters</p>
                      <CrystalSecondaryButton
                        size="sm"
                        onClick={() => {
                          setHistoryQuery('');
                          setHistoryStatus('all');
                          setHistoryCategory('all');
                        }}
                      >
                        Reset Filters
                      </CrystalSecondaryButton>
                    </div>
                  ) : (
                    <div className="space-y-2.5" data-testid="payment-history-list">
                      {filteredPayments.map((payment) => (
                        <div
                          key={payment.id}
                          className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-4"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                                {payment.demoTransactionReference}
                              </span>
                              <PaymentStatusBadge status={payment.status} />
                            </div>
                            <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                              {payment.restaurantName}
                            </p>
                            <p className="text-xs text-[var(--role-text-muted)]">
                              {new Date(payment.createdAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}{' '}
                              · {payment.provider} ({PAYMENT_CATEGORY_LABELS[payment.paymentMethod]})
                              {payment.orderId ? ` · ${payment.orderId}` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <span className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums">
                              {formatINR(payment.amount)}
                            </span>
                            <CrystalSecondaryButton
                              size="sm"
                              leftIcon={<Receipt className="h-3.5 w-3.5" />}
                              onClick={() => setSelectedReceipt(payment)}
                            >
                              Details &amp; Receipt
                            </CrystalSecondaryButton>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </GlassCard>
              )}

              {/* ========================================================= */}
              {/* 9. RESERVATION HISTORY                                    */}
              {/* ========================================================= */}
              {activeSection === 'reservation-history' && (
                <GlassCard variant="strong" className="p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        Reservation History
                      </h2>
                      <p className="text-xs text-[var(--role-text-muted)]">
                        {bookings.length} dining reservations linked to your RESTORA profile.
                      </p>
                    </div>
                    <CrystalSecondaryButton size="sm" onClick={() => navigate('/my-bookings')}>
                      Open Full Bookings Tracker
                    </CrystalSecondaryButton>
                  </div>

                  <div className="space-y-3">
                    {bookings.map((b) => (
                      <div
                        key={b.id}
                        className="p-4 rounded-2xl bg-white/75 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-extrabold text-[#6F4E37] dark:text-[#E6E0F0]">
                              {b.bookingCode}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#E6E0F0]/80 dark:bg-white/10 text-[11px] font-bold capitalize text-[#4A3323] dark:text-[#E6E0F0]">
                              {b.status.replace('_', ' ')}
                            </span>
                          </div>
                          <p className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                            {b.restaurantName}
                          </p>
                          <p className="text-xs text-[var(--role-text-muted)] flex flex-wrap items-center gap-x-2">
                            <span>
                              {b.date} at {b.time}
                            </span>
                            <span>·</span>
                            <span>
                              Table {b.tableNumber} ({b.section})
                            </span>
                            <span>·</span>
                            <span>{b.partySize} Guests</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            to={`/my-bookings?booking=${b.id}`}
                            className="px-3 py-2 rounded-xl bg-[#E6E0F0]/75 dark:bg-white/10 text-xs font-bold text-[#4A3323] dark:text-[#E6E0F0]"
                          >
                            Track Order
                          </Link>
                          {(b.status === 'confirmed' || b.status === 'pending') && (
                            <CrystalPrimaryButton
                              size="sm"
                              onClick={() => navigate(`/checkout?reservation=${b.id}`)}
                            >
                              Proceed to Pay
                            </CrystalPrimaryButton>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              )}

              {/* ========================================================= */}
              {/* 10. GIFT CARDS STUDIO                                     */}
              {/* ========================================================= */}
              {activeSection === 'gift-cards' && <GiftCardsStudioPanel />}

              {/* ========================================================= */}
              {/* 10B. REVIEW HISTORY                                       */}
              {/* ========================================================= */}
              {activeSection === 'review-history' && (
                <CustomerReviewHistoryPanel
                  customerId={customer.id}
                  customerName={customer.name}
                />
              )}

              {/* ========================================================= */}
              {/* 11. SECURITY AND PRIVACY                                  */}
              {/* ========================================================= */}
              {activeSection === 'security' && (
                <GlassCard variant="strong" className="p-6 space-y-5">
                  <div>
                    <h2 className="text-xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                      Security &amp; Privacy
                    </h2>
                    <p className="text-xs text-[var(--role-text-muted)]">
                      Manage account safeguards and data visibility across RESTORA partner venues.
                    </p>
                  </div>

                  <div className="rounded-2xl p-4 bg-[#E6E0F0]/60 dark:bg-white/6 border border-[#6F4E37]/18 dark:border-white/12 flex items-start gap-3 text-xs">
                    <Lock className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0] shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        {isDemoModeEnabled()
                          ? 'Frontend Privacy Assurance (Preview Mode)'
                          : 'Privacy & Data Protection Assurance'}
                      </p>
                      <p className="text-[var(--role-text-muted)] leading-relaxed">
                        {isDemoModeEnabled()
                          ? 'Preview preferences, avatar uploads, and demo methods stay local in your browser. RESTORA never collects raw credit card numbers, CVVs, or UPI PINs.'
                          : 'Your account data is protected with Supabase Row Level Security and tokenized payment references. RESTORA never stores raw card numbers, CVVs, or UPI PINs.'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <LiquidGlassSwitch
                      checked={customer.security.twoFactorDemoEnabled}
                      onChange={(checked) =>
                        updateCustomerSecurity({ twoFactorDemoEnabled: checked })
                      }
                      label="Two-Step Verification Prompt (Demo)"
                      description="Require a quick confirmation step before editing sensitive profile details."
                    />
                    <LiquidGlassSwitch
                      checked={customer.security.loginAlertsEnabled}
                      onChange={(checked) =>
                        updateCustomerSecurity({ loginAlertsEnabled: checked })
                      }
                      label="New Device Sign-In Alerts"
                      description="Display session security notices when accessing your diner profile."
                    />
                    <LiquidGlassSwitch
                      checked={customer.security.shareDiningStatsWithVenues}
                      onChange={(checked) =>
                        updateCustomerSecurity({ shareDiningStatsWithVenues: checked })
                      }
                      label="Share Dietary & Seating Notes with Host Desks"
                      description="Helps partner restaurants prepare your preferred table atmosphere."
                    />
                    <LiquidGlassSwitch
                      checked={customer.security.allowPersonalizedRecommendations}
                      onChange={(checked) =>
                        updateCustomerSecurity({ allowPersonalizedRecommendations: checked })
                      }
                      label="Personalized Culinary Recommendations"
                      description="Use your favourite cuisines to highlight matching restaurants."
                    />
                  </div>

                  {/* Change Email & Change Password (Live Supabase Auth) */}
                  <div className="pt-5 border-t border-[#6F4E37]/12 dark:border-white/10 grid grid-cols-1 md:grid-cols-2 gap-5">
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const clean = newEmailDraft.trim().toLowerCase();
                        if (!clean || !clean.includes('@')) {
                          toast({ title: 'Enter a valid email address', variant: 'error' });
                          return;
                        }
                        setEmailSaving(true);
                        const res = await updateEmailAddress(clean);
                        setEmailSaving(false);
                        if (res.error) {
                          toast({ title: 'Could not update email', description: res.error, variant: 'error' });
                          return;
                        }
                        toast({
                          title: 'Verification email sent to new address',
                          description: `Confirm the link sent to ${clean} to finalize your email change.`,
                          variant: 'success',
                        });
                        setNewEmailDraft('');
                      }}
                      className="space-y-3 p-4 rounded-2xl border border-[#6F4E37]/15 bg-white/60 dark:bg-white/5"
                    >
                      <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        Change Registered Email
                      </h3>
                      <p className="text-[11px] text-[var(--role-text-muted)]">
                        Current: <span className="font-semibold">{customer.email}</span> · Verification required on change.
                      </p>
                      <GlassInput
                        label="New Email Address"
                        type="email"
                        value={newEmailDraft}
                        onChange={(e) => setNewEmailDraft(e.target.value)}
                        placeholder="newemail@example.com"
                      />
                      <CrystalSecondaryButton type="submit" size="sm" disabled={emailSaving}>
                        {emailSaving ? 'Sending Verification...' : 'Update & Verify Email'}
                      </CrystalSecondaryButton>
                    </form>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (newPasswordDraft.length < 8 || !/[A-Z]/.test(newPasswordDraft) || !/[0-9]/.test(newPasswordDraft)) {
                          toast({
                            title: 'Weak password',
                            description: 'Password must be at least 8 characters with 1 uppercase letter and 1 number.',
                            variant: 'error',
                          });
                          return;
                        }
                        if (newPasswordDraft !== confirmPasswordDraft) {
                          toast({ title: 'Passwords do not match', variant: 'error' });
                          return;
                        }
                        setPasswordSaving(true);
                        const res = await updatePassword(newPasswordDraft);
                        setPasswordSaving(false);
                        if (res.error) {
                          toast({ title: 'Could not change password', description: res.error, variant: 'error' });
                          return;
                        }
                        toast({ title: 'Password updated cleanly', variant: 'success' });
                        setNewPasswordDraft('');
                        setConfirmPasswordDraft('');
                      }}
                      className="space-y-3 p-4 rounded-2xl border border-[#6F4E37]/15 bg-white/60 dark:bg-white/5"
                    >
                      <h3 className="text-sm font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        Change Account Password
                      </h3>
                      <GlassInput
                        label="New Password"
                        type="password"
                        value={newPasswordDraft}
                        onChange={(e) => setNewPasswordDraft(e.target.value)}
                        placeholder="8+ chars, 1 uppercase, 1 number"
                      />
                      <GlassInput
                        label="Confirm New Password"
                        type="password"
                        value={confirmPasswordDraft}
                        onChange={(e) => setConfirmPasswordDraft(e.target.value)}
                        placeholder="Re-enter password"
                      />
                      <CrystalPrimaryButton type="submit" size="sm" disabled={passwordSaving}>
                        {passwordSaving ? 'Updating Password...' : 'Save New Password'}
                      </CrystalPrimaryButton>
                    </form>
                  </div>
                </GlassCard>
              )}

              {/* ========================================================= */}
              {/* 12. SETTINGS                                              */}
              {/* ========================================================= */}
              {activeSection === 'settings' && (
                <div className="space-y-5">
                  <NightModeCard />

                  <GlassCard variant="strong" className="p-6 space-y-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        Session &amp; Portal Controls
                      </h2>
                      <p className="text-xs text-[var(--role-text-muted)]">
                        Switch between customer mode and hospitality demo portals.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {isAuthenticated ? (
                        <CrystalSecondaryButton
                          size="sm"
                          leftIcon={<LogOut className="h-3.5 w-3.5" />}
                          onClick={async () => {
                            await signOut();
                            toast({ title: 'Signed out safely', variant: 'info' });
                            navigate('/', { replace: true });
                          }}
                        >
                          Sign Out
                        </CrystalSecondaryButton>
                      ) : (
                        <CrystalPrimaryButton
                          size="sm"
                          leftIcon={<LogIn className="h-3.5 w-3.5" />}
                          onClick={() => navigate('/login')}
                        >
                          Sign In to Diner Session
                        </CrystalPrimaryButton>
                      )}
                      <CrystalSecondaryButton size="sm" onClick={() => navigate('/owner/payments')}>
                        View Owner Payments Portal
                      </CrystalSecondaryButton>
                      <CrystalSecondaryButton size="sm" onClick={() => navigate('/staff/billing')}>
                        View Staff Billing Desk
                      </CrystalSecondaryButton>
                    </div>
                  </GlassCard>

                  <GlassCard variant="strong" className="p-6 space-y-4">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        DPDP Act Data Rights &amp; Legal Policies
                      </h2>
                      <p className="text-xs text-[var(--role-text-muted)]">
                        Export your RESTORA JSON profile/booking archive or request personal data erasure under Indian DPDP Act principles.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <CrystalSecondaryButton
                        size="sm"
                        onClick={async () => {
                          const res = await livePlatformService.exportCustomerData();
                          if (res.error || !res.data) {
                            toast({
                              title: 'Export requires live sign-in',
                              description: res.error ?? 'Sign in via Supabase Auth to export your records.',
                              variant: 'error',
                            });
                            return;
                          }
                          const blob = new Blob([JSON.stringify(res.data, null, 2)], {
                            type: 'application/json',
                          });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `restora-data-export-${new Date().toISOString().slice(0, 10)}.json`;
                          a.click();
                          URL.revokeObjectURL(url);
                          toast({ title: 'RESTORA data archive downloaded', variant: 'success' });
                        }}
                      >
                        Export My Data (JSON)
                      </CrystalSecondaryButton>
                      <CrystalSecondaryButton
                        size="sm"
                        onClick={async () => {
                          const res = await livePlatformService.requestCustomerDeletion(
                            'Customer self-service DPDP erasure request from Profile Settings.'
                          );
                          if (res.error) {
                            toast({ title: 'Could not submit request', description: res.error, variant: 'error' });
                            return;
                          }
                          toast({
                            title: 'Data Deletion Request Logged',
                            description: res.note ?? 'Submitted to compliance queue.',
                            variant: 'info',
                          });
                        }}
                      >
                        Request Data Deletion
                      </CrystalSecondaryButton>
                      <Link
                        to="/legal/privacy"
                        className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline px-2"
                      >
                        Privacy Policy
                      </Link>
                      <Link
                        to="/legal/terms"
                        className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline px-2"
                      >
                        Terms &amp; Conditions
                      </Link>
                      <Link
                        to="/legal/cancellation-refund"
                        className="text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline px-2"
                      >
                        Refund Policy
                      </Link>
                    </div>
                  </GlassCard>
                </div>
              )}

              {/* ========================================================= */}
              {/* RESTORA 3.0 PROFILE SECTIONS                              */}
              {/* ========================================================= */}
              {activeSection === 'taste-profile' && <TasteProfilePanel />}
              {activeSection === 'order-history' && <CustomerOrderHistoryPanel />}
              {activeSection === 'accessibility' && <AccessibilityPreferencesPanel />}
              {activeSection === 'support-activity' && <CustomerSupportAndActivityPanel />}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>

      {/* Edit Profile Modal */}
      <EditProfileModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        customer={customer}
        onSave={async (patch) => {
          const res = await updateCustomerProfile(patch);
          if (res.error) {
            toast({
              title: 'Could not save profile',
              description: res.error,
              variant: 'error',
            });
            return;
          }
          toast({
            title: 'Profile updated',
            description: 'Your personal details have been saved to your account.',
            variant: 'success',
          });
        }}
      />

      {/* Indian Mobile OTP Verification Modal */}
      <GlassModal
        open={otpModalOpen}
        onClose={() => setOtpModalOpen(false)}
        title="Verify Indian Mobile Number (+91 OTP)"
        subtitle="Uses Supabase Phone Auth + configured SMS provider. Verification badges are granted strictly after server OTP validation."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-xs">
          {otpError && (
            <div className="p-3 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 font-semibold">
              {otpError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="font-semibold block">Mobile Number</label>
            <div className="flex gap-2">
              <select
                value={otpCountryCode}
                onChange={(e) => setOtpCountryCode(e.target.value)}
                disabled={Boolean(otpSentToE164)}
                className="px-2.5 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 font-bold"
              >
                {COUNTRY_CALLING_CODES.map((opt) => (
                  <option key={`${opt.country}-${opt.code}`} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <input
                type="tel"
                inputMode="numeric"
                value={otpNationalNumber}
                onChange={(e) => setOtpNationalNumber(e.target.value)}
                disabled={Boolean(otpSentToE164)}
                placeholder="9876543210"
                className="flex-1 px-3 py-2 rounded-xl border border-[#6F4E37]/25 bg-white/80 font-mono"
              />
            </div>
          </div>

          {!otpSentToE164 ? (
            <div className="flex justify-end gap-2">
              <CrystalSecondaryButton size="sm" onClick={() => setOtpModalOpen(false)}>
                Cancel
              </CrystalSecondaryButton>
              <CrystalPrimaryButton
                size="sm"
                disabled={otpLoading}
                onClick={async () => {
                  const check = normalizeToE164Phone(otpNationalNumber, otpCountryCode);
                  if (!check.valid || !check.e164) {
                    setOtpError(check.error ?? 'Enter a valid mobile number.');
                    return;
                  }
                  setOtpError(null);
                  setOtpLoading(true);
                  const res = await sendMobileOtp(check.e164);
                  setOtpLoading(false);
                  if (res.error) {
                    setOtpError(res.error);
                    return;
                  }
                  setOtpSentToE164(check.e164);
                  setOtpCooldown(60);
                  toast({
                    title: 'OTP sent to mobile',
                    description: `Enter the verification code sent to ${check.e164}.`,
                    variant: 'success',
                  });
                }}
              >
                {otpLoading ? 'Sending OTP...' : 'Send Verification OTP'}
              </CrystalPrimaryButton>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="font-semibold text-emerald-800 bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                OTP requested for <span className="font-mono">{otpSentToE164}</span>
              </p>
              <GlassInput
                label="6-Digit OTP Code"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={otpCooldown > 0 || otpLoading}
                  onClick={async () => {
                    if (!otpSentToE164) return;
                    setOtpLoading(true);
                    const res = await sendMobileOtp(otpSentToE164);
                    setOtpLoading(false);
                    if (res.error) {
                      setOtpError(res.error);
                    } else {
                      setOtpCooldown(60);
                      toast({ title: 'OTP re-sent', variant: 'info' });
                    }
                  }}
                  className="text-xs font-bold text-[#6F4E37] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  {otpCooldown > 0 ? `Resend OTP in ${otpCooldown}s` : 'Resend OTP'}
                </button>
                <div className="flex gap-2">
                  <CrystalSecondaryButton
                    size="sm"
                    onClick={() => {
                      setOtpSentToE164(null);
                      setOtpCode('');
                      setOtpError(null);
                    }}
                  >
                    Change Number
                  </CrystalSecondaryButton>
                  <CrystalPrimaryButton
                    size="sm"
                    disabled={otpLoading || otpCode.trim().length < 4}
                    onClick={async () => {
                      if (!otpSentToE164) return;
                      setOtpError(null);
                      setOtpLoading(true);
                      const res = await verifyMobileOtp(otpSentToE164, otpCode);
                      setOtpLoading(false);
                      if (res.error) {
                        setOtpError(res.error);
                        return;
                      }
                      toast({
                        title: 'Mobile number verified!',
                        description: `${otpSentToE164} is now verified on your RESTORA account.`,
                        variant: 'success',
                      });
                      setOtpModalOpen(false);
                    }}
                  >
                    {otpLoading ? 'Verifying...' : 'Confirm OTP'}
                  </CrystalPrimaryButton>
                </div>
              </div>
            </div>
          )}
        </div>
      </GlassModal>

      {/* Profile Photo Modal */}
      <ProfilePhotoModal
        open={photoModalOpen}
        onClose={() => setPhotoModalOpen(false)}
        currentPhoto={customer.profileImage}
        customerName={customer.name}
        onSaveFile={
          !isDemoModeEnabled() && user?.id
            ? async (file) => {
                const uploaded = await uploadUserAvatar(user.id, file);
                if (uploaded.error || !uploaded.publicUrl) {
                  return { error: uploaded.error ?? 'Upload failed.' };
                }
                const saved = await updateProfilePhoto(uploaded.publicUrl);
                if (saved.error) return saved;
                toast({
                  title: 'Profile picture saved',
                  description: 'Uploaded to Supabase Storage and updated across your profile.',
                  variant: 'success',
                });
                return { error: null };
              }
            : undefined
        }
        onSavePhoto={async (dataUrl) => {
          const res = await updateProfilePhoto(dataUrl);
          if (res.error) {
            toast({ title: 'Failed to save photo', description: res.error, variant: 'error' });
            return;
          }
          toast({
            title: 'Profile picture saved',
            description: 'Displayed across RESTORA navigation and your Digital Dining Pass.',
            variant: 'success',
          });
        }}
        onRemovePhoto={async () => {
          const res = await removeProfilePhoto();
          if (res.error) {
            toast({ title: 'Failed to remove photo', description: res.error, variant: 'error' });
            return;
          }
          toast({ title: 'Profile picture removed', variant: 'info' });
        }}
      />

      {/* Transaction Details & Receipt Modal */}
      <TransactionReceiptModal
        payment={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />

      {/* Add Demo Payment Method Modal */}
      <GlassModal
        open={addMethodOpen}
        onClose={() => setAddMethodOpen(false)}
        title="Add Demo Payment Method"
        subtitle="Masked demonstration details only — never enter real card numbers, CVVs, or UPI PINs."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleAddMethodSubmit} className="space-y-4">
          <LiquidGlassSelect
            label="Payment Category"
            value={newMethodType}
            onChange={(val) => {
              const cat = val as Exclude<PaymentMethodCategory, 'other'>;
              setNewMethodType(cat);
              setNewMethodProvider(DEMO_PROVIDERS_BY_TYPE[cat][0].value);
            }}
            options={[
              { value: 'upi', label: 'UPI (Google Pay, PhonePe, Paytm, BHIM)' },
              { value: 'card', label: 'Demo Masked Card (Visa, Mastercard, RuPay, AmEx)' },
              { value: 'netbanking', label: 'Net Banking (Demo Bank)' },
              { value: 'wallet', label: 'Digital Wallet (Demo)' },
            ]}
          />

          <LiquidGlassSelect
            label="Provider"
            value={newMethodProvider}
            onChange={setNewMethodProvider}
            options={DEMO_PROVIDERS_BY_TYPE[newMethodType].map((p) => ({
              value: p.value,
              label: p.label,
            }))}
          />

          {newMethodType === 'upi' && (
            <GlassInput
              label="Masked Demo UPI Handle"
              value={newMethodUpiHandle}
              onChange={(e) => setNewMethodUpiHandle(e.target.value)}
              placeholder="e.g. ananya***@okaxis"
            />
          )}

          {newMethodType === 'card' && (
            <GlassInput
              label="Last 4 Demo Digits Only (Never enter full card number)"
              value={newMethodLast4}
              maxLength={4}
              onChange={(e) => setNewMethodLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="4242"
            />
          )}

          <GlassInput
            label="Display Nickname"
            value={newMethodLabel}
            onChange={(e) => setNewMethodLabel(e.target.value)}
            placeholder="e.g. Weekend Dining UPI"
          />

          <LiquidGlassSwitch
            checked={newMethodPreferred}
            onChange={setNewMethodPreferred}
            label="Set as Preferred Payment Method"
            description="Pre-selects this instrument in RESTORA Checkout."
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-[#6F4E37]/12 dark:border-white/10">
            <CrystalSecondaryButton size="sm" onClick={() => setAddMethodOpen(false)}>
              Cancel
            </CrystalSecondaryButton>
            <CrystalPrimaryButton type="submit" size="sm">
              Save Demo Method
            </CrystalPrimaryButton>
          </div>
        </form>
      </GlassModal>
    </div>
  );
};
