import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Receipt,
  ShieldCheck,
  Sparkles,
  Tag,
  XCircle,
} from 'lucide-react';
import {
  CrystalPrimaryButton,
  CrystalSecondaryButton,
  GlassCard,
  LiquidGlassSelect,
} from '../../components/crystal';
import {
  PaymentMethodSelector,
  type SelectedPaymentOption,
} from '../../components/payments/PaymentMethodSelector';
import {
  PaymentStatusBadge,
  TransactionReceiptModal,
} from '../../components/profile/TransactionReceiptModal';
import { isDemoModeEnabled, IS_RAZORPAY_CLIENT_CONFIGURED } from '../../config/environment';
import { useToast } from '../../components/ui';
import { formatINR } from '../../data/indianDemoData';
import { useAuth } from '../../hooks/useAuth';
import { useCustomerPayments } from '../../hooks/useCustomerPayments';
import { useGstBilling } from '../../hooks/useGstBilling';
import { useOrderTracking } from '../../hooks/useOrderTracking';
import { useRestoraEcosystem } from '../../hooks/useRestoraEcosystem';
import { computeIndiaGstBreakdown, livePlatformService } from '../../services/livePlatformService';
import {
  isVenueSettlementProvider,
  PAYMENT_CATEGORY_LABELS,
  validateAlternativeBalancePayment,
  type DemoPaymentRecord,
  type DemoPaymentStatus,
  type PaymentLineItem,
} from '../../services/payments/paymentRules';

interface CheckoutBillCandidate {
  id: string;
  label: string;
  restaurantId: string;
  restaurantName: string;
  orderId?: string;
  reservationId?: string;
  tableNumber?: string;
  items: PaymentLineItem[];
}

const WORKFLOW_STEPS = [
  '1. Bill',
  '2. Method',
  '3. Verify',
  '4. Process',
  '5. Receipt',
];

export const CheckoutPage: React.FC = () => {
  const { orderId: routeOrderId } = useParams<{ orderId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const { orders, bookings } = useOrderTracking();
  const { isAuthenticated, profile } = useAuth();
  const { availablePoints } = useRestoraEcosystem();
  const { getSettingsForRestaurant, createDraftInvoice, finalizeInvoice, recordInvoicePayment } =
    useGstBilling();
  const {
    customer,
    savedMethods,
    totalGiftCardBalanceInr,
    processDemoPayment,
  } = useCustomerPayments();

  // Build live bill candidates from active orders and reservations
  const billCandidates = useMemo<CheckoutBillCandidate[]>(() => {
    const list: CheckoutBillCandidate[] = [];

    for (const ord of orders) {
      list.push({
        id: `order:${ord.id}`,
        label: `${ord.orderNumber} · ${ord.restaurantName} (Table ${ord.tableNumber})`,
        restaurantId: ord.restaurantId,
        restaurantName: ord.restaurantName,
        orderId: ord.orderNumber,
        reservationId: ord.bookingCode,
        tableNumber: ord.tableNumber,
        items: ord.items.map((it) => ({
          name: it.name,
          quantity: it.quantity,
          unitPriceInr: it.unitPriceInr,
        })),
      });
    }

    for (const res of bookings) {
      if (res.status === 'cancelled') continue;
      const alreadyHasOrder = orders.some((o) => o.reservationId === res.id);
      if (alreadyHasOrder) continue;
      list.push({
        id: `res:${res.id}`,
        label: `${res.bookingCode} · ${res.restaurantName} (Table ${res.tableNumber} Deposit)`,
        restaurantId: res.restaurantId,
        restaurantName: res.restaurantName,
        reservationId: res.bookingCode,
        tableNumber: res.tableNumber,
        items: [
          {
            name: `Curated Table Dining Cover (${res.partySize} Guests)`,
            quantity: res.partySize,
            unitPriceInr: 450,
          },
          {
            name: 'Chef Welcome Tasting Amuse-Bouche',
            quantity: 1,
            unitPriceInr: 480,
          },
        ],
      });
    }

    if (list.length === 0 && isDemoModeEnabled()) {
      list.push({
        id: 'sample:surya',
        label: 'ORD-DEMO · Surya Mahal Lake Courtyard (Table R-01)',
        restaurantId: 'demo-rest-surya-mahal',
        restaurantName: 'Surya Mahal Lake Courtyard',
        orderId: 'ORD-4099',
        reservationId: 'RST-849201',
        tableNumber: 'R-01',
        items: [
          { name: 'Mewari Lal Maas', quantity: 1, unitPriceInr: 890 },
          { name: '24-Hour Copper Handi Dal Makhani', quantity: 1, unitPriceInr: 620 },
          { name: 'Kesar Thandai Flight', quantity: 2, unitPriceInr: 290 },
        ],
      });
    }

    return list;
  }, [bookings, orders]);

  const initialCandidateId = useMemo(() => {
    const queryOrder = routeOrderId ?? searchParams.get('order');
    const queryRes = searchParams.get('reservation');
    if (queryOrder) {
      const match = billCandidates.find(
        (c) => c.id === `order:${queryOrder}` || c.orderId === queryOrder
      );
      if (match) return match.id;
    }
    if (queryRes) {
      const matchByOrder = orders.find((o) => o.reservationId === queryRes);
      if (matchByOrder) {
        const match = billCandidates.find((c) => c.id === `order:${matchByOrder.id}`);
        if (match) return match.id;
      }
      const matchRes = billCandidates.find((c) => c.id === `res:${queryRes}`);
      if (matchRes) return matchRes.id;
    }
    return billCandidates[0]?.id ?? '';
  }, [billCandidates, orders, routeOrderId, searchParams]);

  const [selectedBillId, setSelectedBillId] = useState(initialCandidateId);
  const activeBill = useMemo(
    () => billCandidates.find((c) => c.id === selectedBillId) ?? billCandidates[0],
    [billCandidates, selectedBillId]
  );

  // Preferred saved method default
  const preferredSaved = savedMethods.find((m) => m.isPreferred) ?? savedMethods[0];
  const [selectedMethod, setSelectedMethod] = useState<SelectedPaymentOption>(() => ({
    category: preferredSaved?.type ?? 'upi',
    provider: preferredSaved?.provider ?? 'Google Pay',
    maskedIdentifier:
      preferredSaved?.maskedIdentifier ?? (isDemoModeEnabled() ? 'ananya***@okhdfcbank' : undefined),
    subDetail: preferredSaved ? 'Preferred saved method' : 'Instant UPI checkout',
  }));

  const [promoApplied, setPromoApplied] = useState(() => isDemoModeEnabled());
  const [simulatedOutcome, setSimulatedOutcome] = useState<'auto' | DemoPaymentStatus>('auto');
  const [processing, setProcessing] = useState(false);
  const [completedRecord, setCompletedRecord] = useState<DemoPaymentRecord | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Compute transparent INR totals driven by business GST settings (never hardcoded globally)
  const gstSettings = useMemo(
    () => (activeBill ? getSettingsForRestaurant(activeBill.restaurantId) : null),
    [activeBill, getSettingsForRestaurant]
  );
  const effectiveGstRate = useMemo(() => {
    if (!gstSettings) return 5;
    if (
      gstSettings.gst_registration_status === 'unregistered' ||
      gstSettings.gst_registration_status === 'composition'
    ) {
      return 0;
    }
    return gstSettings.default_cgst_rate + gstSettings.default_sgst_rate;
  }, [gstSettings]);

  const subtotalInr = useMemo(
    () => (activeBill ? activeBill.items.reduce((sum, it) => sum + it.quantity * it.unitPriceInr, 0) : 0),
    [activeBill]
  );
  const discountInr = promoApplied ? Math.min(250, Math.round(subtotalInr * 0.1)) : 0;
  const taxableAfterDiscountInr = Math.max(0, subtotalInr - discountInr);
  const taxInr = Math.round((taxableAfterDiscountInr * effectiveGstRate) / 100);
  // Only charge service fee when explicitly applicable (no silent unconfigured surcharges)
  const serviceChargeInr = 0;
  const finalAmountInr = Math.max(0, taxableAfterDiscountInr + taxInr + serviceChargeInr);

  const isCashLike = isVenueSettlementProvider(selectedMethod.provider);

  const balanceValidation = useMemo(
    () =>
      validateAlternativeBalancePayment({
        provider: selectedMethod.provider,
        finalAmountInr,
        giftCardBalanceInr: totalGiftCardBalanceInr,
        availableRewardPoints: availablePoints,
      }),
    [availablePoints, finalAmountInr, selectedMethod.provider, totalGiftCardBalanceInr]
  );

  const activeStepIndex = completedRecord ? 4 : processing ? 3 : 2;

  const handleConfirmDemoPayment = async () => {
    setCheckoutError(null);
    if (!activeBill) {
      setCheckoutError('No active order or booking bill selected.');
      return;
    }
    if (!balanceValidation.allowed && simulatedOutcome !== 'failed_demo') {
      setCheckoutError(balanceValidation.message);
      return;
    }

    if (!isDemoModeEnabled()) {
      if (!isAuthenticated) {
        setCheckoutError('Please sign in to initiate a server-verified payment.');
        return;
      }
      setProcessing(true);
      const gst = computeIndiaGstBreakdown({
        subtotalInr: taxableAfterDiscountInr,
        cgstRate: effectiveGstRate / 2,
        sgstRate: effectiveGstRate / 2,
      });
      const mappedMethod =
        selectedMethod.provider.toLowerCase().includes('cash')
          ? 'cash_at_venue'
          : selectedMethod.provider.toLowerCase().includes('counter')
          ? 'pay_at_counter'
          : selectedMethod.category === 'upi'
          ? 'upi'
          : selectedMethod.category === 'card'
          ? 'card'
          : selectedMethod.category === 'netbanking'
          ? 'netbanking'
          : selectedMethod.category === 'wallet'
          ? 'wallet'
          : 'upi';

      const idempotencyKey = `rst-pay-${activeBill.id}-${selectedMethod.provider}-${Math.round(finalAmountInr * 100)}`;
      const matchingOrder = orders.find((o) => o.orderNumber === activeBill.orderId || o.id === activeBill.orderId);
      const matchingRes = bookings.find((b) => b.bookingCode === activeBill.reservationId || b.id === activeBill.reservationId);

      const initiated = await livePlatformService.initiateRazorpayPaymentOrder({
        restaurantId: activeBill.restaurantId,
        orderId: matchingOrder?.id,
        reservationId: matchingRes?.id,
        method: mappedMethod,
        idempotencyKey,
      });

      if (initiated.gatewayUnconfigured) {
        setProcessing(false);
        setCheckoutError(
          'Online Razorpay checkout is waiting for merchant credentials (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET in Supabase Edge Function secrets). Select Cash at Restaurant / Pay at Counter or configure Razorpay keys.'
        );
        return;
      }

      if (initiated.error || !initiated.payment) {
        setProcessing(false);
        setCheckoutError(initiated.error ?? 'Could not initiate payment order.');
        return;
      }

      if (initiated.gatewayMode === 'venue_settlement') {
        setProcessing(false);
        setCompletedRecord({
          id: initiated.payment.id,
          customerId: profile?.id ?? '',
          customerName: profile?.full_name ?? customer.name,
          restaurantId: activeBill.restaurantId,
          restaurantName: activeBill.restaurantName,
          orderId: activeBill.orderId,
          reservationId: activeBill.reservationId,
          tableNumber: activeBill.tableNumber,
          items: activeBill.items,
          subtotalInr: gst.subtotalInr,
          taxInr: gst.cgstInr + gst.sgstInr + gst.igstInr,
          serviceChargeInr: gst.serviceChargeInr,
          discountInr,
          amount: initiated.payment.total_cents / 100,
          currency: 'INR',
          paymentMethod: 'other',
          provider: selectedMethod.provider,
          status: 'pending',
          demoTransactionReference: initiated.payment.transaction_ref,
          createdAt: initiated.payment.created_at.slice(0, 19),
          notes: 'Pending settlement recorded in Supabase (GST breakdown applied).',
          isSimulated: false,
        });
        toast({
          title: `Venue Settlement Queued · ${initiated.payment.transaction_ref}`,
          description: 'Recorded in Supabase for table/counter collection.',
          variant: 'info',
        });
        return;
      }

      const RzpConstructor = (window as unknown as {
        Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
      }).Razorpay;

      if (!RzpConstructor || !IS_RAZORPAY_CLIENT_CONFIGURED || !initiated.razorpayOrderId || !initiated.razorpayKeyId) {
        setProcessing(false);
        setCheckoutError(
          'Razorpay web checkout script or VITE_RAZORPAY_KEY_ID is not loaded yet. Payment order was initialized safely without faking completion.'
        );
        return;
      }

      const rzp = new RzpConstructor({
        key: initiated.razorpayKeyId,
        amount: initiated.amountPaise,
        currency: 'INR',
        name: 'RESTORA Hospitality',
        description: `${activeBill.restaurantName} · ${activeBill.orderId ?? activeBill.reservationId ?? 'Order'}`,
        order_id: initiated.razorpayOrderId,
        prefill: {
          name: profile?.full_name ?? customer.name,
          email: profile?.email ?? customer.email,
          contact: profile?.phone ?? customer.phone,
        },
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verified = await livePlatformService.verifyRazorpayPayment({
            razorpayOrderId: resp.razorpay_order_id,
            razorpayPaymentId: resp.razorpay_payment_id,
            razorpaySignature: resp.razorpay_signature,
          });
          setProcessing(false);
          if (!verified.verified || !verified.payment) {
            setCheckoutError(verified.error ?? 'Signature verification failed.');
            return;
          }
          setCompletedRecord({
            id: verified.payment.id,
            customerId: profile?.id ?? '',
            customerName: profile?.full_name ?? customer.name,
            restaurantId: activeBill.restaurantId,
            restaurantName: activeBill.restaurantName,
            orderId: activeBill.orderId,
            reservationId: activeBill.reservationId,
            tableNumber: activeBill.tableNumber,
            items: activeBill.items,
            subtotalInr: verified.payment.subtotal_cents / 100,
            taxInr: (verified.payment.cgst_cents + verified.payment.sgst_cents) / 100,
            serviceChargeInr: verified.payment.service_charge_cents / 100,
            discountInr: 0,
            amount: verified.payment.total_cents / 100,
            currency: 'INR',
            paymentMethod: selectedMethod.category,
            provider: 'Razorpay',
            status: 'paid_demo',
            demoTransactionReference: verified.payment.transaction_ref,
            createdAt: verified.payment.created_at.slice(0, 19),
            notes: verified.invoiceNumber ? `Verified GST Invoice ${verified.invoiceNumber}` : 'Verified Razorpay Payment',
            isSimulated: false,
          });
          toast({
            title: `Payment Verified · ${verified.invoiceNumber ?? verified.payment.transaction_ref}`,
            variant: 'success',
          });
        },
        modal: {
          ondismiss: () => setProcessing(false),
        },
      });
      rzp.open();
      return;
    }

    setProcessing(true);

    window.setTimeout(() => {
      const resolvedOutcome: DemoPaymentStatus | undefined =
        simulatedOutcome === 'auto' ? undefined : simulatedOutcome;

      const result = processDemoPayment({
        restaurantId: activeBill.restaurantId,
        restaurantName: activeBill.restaurantName,
        orderId: activeBill.orderId,
        reservationId: activeBill.reservationId,
        tableNumber: activeBill.tableNumber,
        items: activeBill.items,
        subtotalInr,
        taxInr,
        serviceChargeInr,
        discountInr,
        amount: finalAmountInr,
        paymentMethod: selectedMethod.category,
        provider: selectedMethod.provider,
        maskedIdentifier: selectedMethod.maskedIdentifier,
        outcome: resolvedOutcome,
      });

      setProcessing(false);

      if (!result.ok || !result.record) {
        setCheckoutError(result.error ?? 'Could not complete demo payment.');
        return;
      }

      setCompletedRecord(result.record);
      if (result.record.status === 'paid_demo' && gstSettings) {
        const matchedOrd = orders.find((o) => o.orderNumber === activeBill.orderId || o.id === activeBill.orderId);
        const matchedRes = bookings.find((b) => b.bookingCode === activeBill.reservationId || b.id === activeBill.reservationId);
        void createDraftInvoice({
          restaurantId: activeBill.restaurantId,
          orderId: matchedOrd?.id || null,
          reservationId: matchedRes?.id || null,
          buyerName: customer.name,
          buyerEmail: profile?.email || null,
          tableNumber: activeBill.tableNumber || null,
          orderNumber: activeBill.orderId || activeBill.reservationId || null,
          lines: activeBill.items.map((it) => ({
            description: it.name,
            hsn_sac: '996331',
            quantity: it.quantity,
            unit_rate_paise: Math.round(it.unitPriceInr * 100),
            gst_rate: effectiveGstRate,
            supply_category: 'food' as const,
          })),
          invoiceDiscountPaise: Math.round(discountInr * 100),
          submitForReview: gstSettings.require_owner_approval_before_issue,
          isSample: true,
        }).then(async (invRes) => {
          if (invRes.ok && invRes.invoice && !gstSettings.require_owner_approval_before_issue) {
            await finalizeInvoice(invRes.invoice.id);
            await recordInvoicePayment({
              invoiceId: invRes.invoice.id,
              amountPaise: Math.round(finalAmountInr * 100),
              paymentMethod: selectedMethod.provider,
              paymentReference: result.record?.demoTransactionReference || 'DEMO-PAY',
            });
          }
        });
      }
      toast({
        title:
          result.record.status === 'paid_demo'
            ? `Demo Payment Confirmed · ${result.record.demoTransactionReference}`
            : result.record.status === 'pending'
            ? `Pending Payment Recorded · ${result.record.demoTransactionReference}`
            : `Demo Payment Status: ${result.record.status.replace(/_/g, ' ')}`,
        description: `${formatINR(result.record.amount)} via ${result.record.provider}`,
        variant:
          result.record.status === 'failed_demo'
            ? 'error'
            : result.record.status === 'pending'
            ? 'info'
            : 'success',
      });
    }, 750);
  };

  return (
    <div
      className="pt-6 sm:pt-8 pb-24 md:pb-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6"
      data-testid="restora-checkout-page"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to My Bookings</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#2C1E15] dark:text-[#F4F1F8]">
            RESTORA Checkout
          </h1>
          <p className="text-xs text-[var(--role-text-muted)]">
            {isDemoModeEnabled()
              ? 'Simulated frontend payment experience · No real banking credentials or payment gateways are charged.'
              : 'INR GST-compliant checkout backed by Razorpay signature verification & Supabase Edge Functions.'}
          </p>
        </div>

        {/* Stepper Indicator */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl crystal-glass">
          {WORKFLOW_STEPS.map((label, idx) => {
            const done = idx <= activeStepIndex;
            return (
              <span
                key={label}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold transition-colors ${
                  done
                    ? 'crystal-mocha-surface text-white'
                    : 'text-[var(--role-text-muted)]'
                }`}
              >
                {label}
              </span>
            );
          })}
        </div>
      </div>

      {/* Processing / Completed Result View */}
      {completedRecord ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <GlassCard
            variant="strong"
            className="p-6 sm:p-8 max-w-2xl mx-auto text-center space-y-5"
            data-testid="checkout-confirmation-card"
          >
            <div className="mx-auto h-16 w-16 rounded-full crystal-glass flex items-center justify-center">
              {completedRecord.status === 'paid_demo' ? (
                <CheckCircle2 className="h-9 w-9 text-emerald-600 dark:text-emerald-400" />
              ) : completedRecord.status === 'pending' ? (
                <Clock className="h-9 w-9 text-amber-600 dark:text-amber-400" />
              ) : (
                <XCircle className="h-9 w-9 text-[#9E3A33] dark:text-[#F4A6A0]" />
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-center">
                <PaymentStatusBadge status={completedRecord.status} />
              </div>
              <h2 className="text-2xl font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                {completedRecord.status === 'pending'
                  ? 'Pending Settlement Recorded'
                  : completedRecord.isSimulated === false
                  ? 'Payment Verified & Settled'
                  : completedRecord.status === 'paid_demo'
                  ? 'Demo Payment Successful'
                  : 'Simulated Payment Failed'}
              </h2>
              <p className="text-xs text-[var(--role-text-muted)] max-w-md mx-auto">
                {completedRecord.status === 'pending'
                  ? 'Your table bill is queued as Pending. Floor staff can mark it collected at your table or counter.'
                  : completedRecord.isSimulated === false
                  ? 'Payment signature verified via Razorpay and recorded with GST invoice breakdown in Supabase.'
                  : completedRecord.status === 'paid_demo'
                  ? 'Your simulated settlement has been added to Payment History and synced with Owner and Staff billing portals.'
                  : 'No funds were moved. You may retry with any other simulated payment method.'}
              </p>
            </div>

            <div className="rounded-2xl p-4 bg-white/75 dark:bg-white/6 border border-[#6F4E37]/15 dark:border-white/12 grid grid-cols-1 sm:grid-cols-2 gap-3 text-left text-xs">
              <div>
                <p className="text-[11px] text-[var(--role-text-muted)]">
                  {completedRecord.isSimulated === false ? 'Transaction Reference' : 'Demo Transaction Ref'}
                </p>
                <p
                  className="font-mono font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5"
                  data-testid="checkout-tx-ref"
                >
                  {completedRecord.demoTransactionReference}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--role-text-muted)]">Amount Payable (INR)</p>
                <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8] tabular-nums mt-0.5">
                  {formatINR(completedRecord.amount)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--role-text-muted)]">Venue &amp; Table</p>
                <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5">
                  {completedRecord.restaurantName}
                  {completedRecord.tableNumber ? ` · Table ${completedRecord.tableNumber}` : ''}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[var(--role-text-muted)]">Payment Method</p>
                <p className="font-bold text-[#2C1E15] dark:text-[#F4F1F8] mt-0.5">
                  {completedRecord.provider} (
                  {PAYMENT_CATEGORY_LABELS[completedRecord.paymentMethod]})
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              <CrystalPrimaryButton
                size="sm"
                leftIcon={<Receipt className="h-3.5 w-3.5" />}
                onClick={() => setReceiptOpen(true)}
                data-testid="checkout-view-receipt-btn"
              >
                View Printable Receipt
              </CrystalPrimaryButton>
              <CrystalSecondaryButton
                size="sm"
                onClick={() => navigate('/profile/payment-history')}
              >
                Open Payment History
              </CrystalSecondaryButton>
              <CrystalSecondaryButton
                size="sm"
                onClick={() => {
                  setCompletedRecord(null);
                  setCheckoutError(null);
                }}
              >
                Pay Another Bill
              </CrystalSecondaryButton>
            </div>
          </GlassCard>
        </motion.div>
      ) : !activeBill ? (
        <GlassCard variant="strong" className="p-8 text-center space-y-4 max-w-xl mx-auto">
          <div className="mx-auto h-12 w-12 rounded-2xl crystal-glass flex items-center justify-center text-[#6F4E37] dark:text-[#E6E0F0]">
            <Receipt className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
              No Pending Orders or Bills Ready for Checkout
            </h2>
            <p className="text-xs text-[var(--role-text-muted)] max-w-md mx-auto">
              Reserve a dining table or place a table QR order first, then return here to complete payment with Razorpay or settle at the venue.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <CrystalPrimaryButton size="sm" onClick={() => navigate('/restaurants')}>
              Explore Restaurants
            </CrystalPrimaryButton>
            <CrystalSecondaryButton size="sm" onClick={() => navigate('/my-bookings')}>
              View My Bookings
            </CrystalSecondaryButton>
          </div>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Active Bill Selector & 5-Category Payment Selector */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-5">
            <GlassCard variant="strong" className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                    Select Active Order or Reservation Bill
                  </h2>
                  <p className="text-xs text-[var(--role-text-muted)]">
                    Linked directly to your live RESTORA bookings and table orders.
                  </p>
                </div>
              </div>

              <LiquidGlassSelect
                ariaLabel="Choose order or reservation to pay"
                value={activeBill.id}
                onChange={setSelectedBillId}
                options={billCandidates.map((c) => ({
                  value: c.id,
                  label: c.label,
                }))}
              />
            </GlassCard>

            <GlassCard variant="strong" className="p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  Choose Payment Method
                </h2>
                <p className="text-xs text-[var(--role-text-muted)]">
                  Select from UPI, masked demo cards, Net Banking, digital wallets, Cash/Counter,
                  Gift Cards, or Reward Points.
                </p>
              </div>

              <PaymentMethodSelector
                selected={selectedMethod}
                onSelect={(opt) => {
                  setSelectedMethod(opt);
                  setCheckoutError(null);
                }}
                finalAmountInr={finalAmountInr}
                restaurantName={activeBill.restaurantName}
                savedMethods={savedMethods}
                giftCardBalanceInr={totalGiftCardBalanceInr}
                availableRewardPoints={availablePoints}
              />
            </GlassCard>

            {/* Demo Simulation Outcome Control */}
            {isDemoModeEnabled() && (
              <GlassCard variant="lavender" className="p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#6F4E37] dark:text-[#E6E0F0]" />
                    <div>
                      <p className="text-xs font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                        Frontend Simulation Mode
                      </p>
                      <p className="text-[11px] text-[var(--role-text-muted)]">
                        Test any checkout outcome without touching real payment gateways.
                      </p>
                    </div>
                  </div>
                  <div className="w-56">
                    <LiquidGlassSelect
                      ariaLabel="Simulated payment outcome"
                      size="sm"
                      value={simulatedOutcome}
                      onChange={(v) => setSimulatedOutcome(v as 'auto' | DemoPaymentStatus)}
                      options={[
                        {
                          value: 'auto',
                          label: isCashLike ? 'Default (Pending)' : 'Default (Paid Demo)',
                        },
                        { value: 'paid_demo', label: 'Simulate Paid (Demo)' },
                        { value: 'pending', label: 'Simulate Pending' },
                        { value: 'partially_paid_demo', label: 'Simulate Partially Paid' },
                        { value: 'failed_demo', label: 'Simulate Failure (Demo)' },
                      ]}
                    />
                  </div>
                </div>
              </GlassCard>
            )}
          </div>

          {/* Right 5 cols: Sticky INR Order Summary & Confirm Button */}
          <div className="lg:col-span-5 xl:col-span-4 lg:sticky lg:top-24 space-y-4">
            <GlassCard variant="strong" className="p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#6F4E37]/12 dark:border-white/10">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#6F4E37] dark:text-[#E6E0F0]">
                    {activeBill.restaurantName}
                  </p>
                  <p className="text-xs text-[var(--role-text-muted)] mt-0.5 font-mono">
                    {activeBill.orderId || activeBill.reservationId}
                    {activeBill.tableNumber ? ` · Table ${activeBill.tableNumber}` : ''}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-[#E6E0F0]/80 dark:bg-white/10 text-[10px] font-extrabold uppercase text-[#4A3323] dark:text-[#E6E0F0]">
                  INR (₹)
                </span>
              </div>

              {/* Items List */}
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1 text-xs">
                {activeBill.items.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex items-start justify-between gap-2"
                  >
                    <span className="text-[#2C1E15] dark:text-[#F4F1F8]">
                      <span className="font-bold">{item.quantity}×</span> {item.name}
                    </span>
                    <span className="font-bold tabular-nums shrink-0">
                      {formatINR(item.quantity * item.unitPriceInr)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Privilege Discount Toggle */}
              {isDemoModeEnabled() && (
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#E6E0F0]/55 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#4A3323] dark:text-[#E6E0F0]">
                    <Tag className="h-3.5 w-3.5" />
                    <span>RESTORA {customer.membershipTier} Privilege (Demo)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setPromoApplied((v) => !v)}
                    className="text-[11px] font-extrabold text-[#6F4E37] dark:text-[#E6E0F0] hover:underline cursor-pointer"
                  >
                    {promoApplied ? 'Applied (Remove)' : 'Apply 10%'}
                  </button>
                </div>
              )}

              {/* Breakdown */}
              <div className="space-y-1.5 pt-2 border-t border-[#6F4E37]/12 dark:border-white/10 text-xs">
                <div className="flex justify-between text-[var(--role-text-muted)]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatINR(subtotalInr)}</span>
                </div>
                <div className="flex justify-between text-[var(--role-text-muted)]">
                  <span>
                    {effectiveGstRate === 0
                      ? 'Bill of Supply (0% GST)'
                      : `GST (${(effectiveGstRate / 2).toFixed(1)}% CGST + ${(effectiveGstRate / 2).toFixed(1)}% SGST)`}
                  </span>
                  <span className="tabular-nums">{formatINR(taxInr)}</span>
                </div>
                {serviceChargeInr > 0 && (
                  <div className="flex justify-between text-[var(--role-text-muted)]">
                    <span>Service Charge</span>
                    <span className="tabular-nums">{formatINR(serviceChargeInr)}</span>
                  </div>
                )}
                {discountInr > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-300 font-semibold">
                    <span>Privilege Discount</span>
                    <span className="tabular-nums">−{formatINR(discountInr)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-extrabold pt-2.5 border-t border-[#6F4E37]/15 dark:border-white/12 text-[#2C1E15] dark:text-white">
                  <span>Final Payable</span>
                  <span className="tabular-nums" data-testid="checkout-final-amount">
                    {formatINR(finalAmountInr)}
                  </span>
                </div>
              </div>

              {/* Selected Method Preview */}
              <div className="p-3 rounded-2xl bg-white/70 dark:bg-white/6 border border-[#6F4E37]/12 dark:border-white/10 text-xs space-y-0.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--role-text-muted)]">
                  Selected Payment Method
                </p>
                <p className="font-extrabold text-[#2C1E15] dark:text-[#F4F1F8]">
                  {selectedMethod.provider}
                </p>
                {selectedMethod.maskedIdentifier && (
                  <p className="font-mono text-[11px] text-[var(--role-text-muted)]">
                    {selectedMethod.maskedIdentifier}
                  </p>
                )}
              </div>

              {checkoutError && (
                <div
                  role="alert"
                  className="rounded-xl px-3.5 py-2.5 bg-[#9E3A33]/12 border border-[#9E3A33]/30 text-xs font-semibold text-[#9E3A33] dark:text-[#F4A6A0]"
                >
                  {checkoutError}
                </div>
              )}

              <CrystalPrimaryButton
                size="lg"
                className="w-full"
                disabled={processing}
                onClick={handleConfirmDemoPayment}
                data-testid="confirm-demo-payment-btn"
                leftIcon={
                  processing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )
                }
              >
                {processing
                  ? isDemoModeEnabled()
                    ? 'Processing Demo Payment...'
                    : 'Initiating Payment Verification...'
                  : isCashLike
                  ? `Confirm ${selectedMethod.provider} · ${formatINR(finalAmountInr)}`
                  : isDemoModeEnabled()
                  ? `Confirm Demo Payment · ${formatINR(finalAmountInr)}`
                  : `Pay & Verify · ${formatINR(finalAmountInr)}`}
              </CrystalPrimaryButton>

              <p className="text-[10px] text-center text-[var(--role-text-muted)] flex items-center justify-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#6F4E37] dark:text-[#E6E0F0]" />
                <span>
                  {isDemoModeEnabled()
                    ? 'Simulated frontend payment · No real financial credentials collected'
                    : 'Razorpay signature verification & Supabase Edge settlement · Never marks unpaid orders paid'}
                </span>
              </p>
            </GlassCard>
          </div>
        </div>
      )}

      <TransactionReceiptModal
        payment={receiptOpen ? completedRecord : null}
        onClose={() => setReceiptOpen(false)}
      />
    </div>
  );
};
