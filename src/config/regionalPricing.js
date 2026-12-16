/**
 * Central Regional Pricing & Currency Configuration (Single Source of Truth)
 * Shared by both frontend UI and backend Razorpay / Admin APIs.
 *
 * NOTE: Prices shown for non-USD/INR regions are illustrative regional tiers
 * subject to final commercial & Razorpay merchant-account activation review.
 */

export const SUPPORTED_CURRENCIES = {
  INR: {
    code: 'INR',
    symbol: '₹',
    label: 'INR ₹',
    name: 'Indian Rupee',
    minorUnit: 100,
    taxNote: '+ 18% GST (India) where applicable',
    settlementNote: 'Charged & settled in INR.',
    supportsRecurringNote: 'Supports Razorpay recurring cards, UPI AutoPay & eMandate (subject to merchant activation).',
  },
  USD: {
    code: 'USD',
    symbol: '$',
    label: 'USD $',
    name: 'US Dollar',
    minorUnit: 100,
    taxNote: 'Applicable local taxes calculated at checkout',
    settlementNote: 'Displayed & paid in USD; settled in INR for Indian Razorpay merchant accounts.',
    supportsRecurringNote: 'International recurring card billing subject to Razorpay international activation & issuer 3DS.',
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    label: 'GBP £',
    name: 'British Pound',
    minorUnit: 100,
    taxNote: 'VAT / local taxes calculated where applicable',
    settlementNote: 'Displayed & paid in GBP; settled in INR for Indian Razorpay merchant accounts.',
    supportsRecurringNote: 'International recurring card billing subject to Razorpay international activation.',
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    label: 'EUR €',
    name: 'Euro',
    minorUnit: 100,
    taxNote: 'EU VAT / reverse-charge handled where applicable',
    settlementNote: 'Displayed & paid in EUR; settled in INR for Indian Razorpay merchant accounts.',
    supportsRecurringNote: 'International recurring card billing subject to Razorpay international activation & SCA.',
  },
  CAD: {
    code: 'CAD',
    symbol: 'C$',
    label: 'CAD C$',
    name: 'Canadian Dollar',
    minorUnit: 100,
    taxNote: 'Applicable local taxes calculated at checkout',
    settlementNote: 'Displayed & paid in CAD; settled in INR for Indian Razorpay merchant accounts.',
    supportsRecurringNote: 'International card billing subject to Razorpay international activation.',
  },
  AUD: {
    code: 'AUD',
    symbol: 'A$',
    label: 'AUD A$',
    name: 'Australian Dollar',
    minorUnit: 100,
    taxNote: 'Applicable GST/local taxes calculated at checkout',
    settlementNote: 'Displayed & paid in AUD; settled in INR for Indian Razorpay merchant accounts.',
    supportsRecurringNote: 'International card billing subject to Razorpay international activation.',
  },
  AED: {
    code: 'AED',
    symbol: 'د.إ',
    label: 'AED د.إ',
    name: 'UAE Dirham',
    minorUnit: 100,
    taxNote: 'Applicable local taxes calculated at checkout',
    settlementNote: 'Displayed & paid in AED; settled in INR for Indian Razorpay merchant accounts.',
    supportsRecurringNote: 'If recurring mandate is unavailable for a card/method, one-time annual/monthly order checkout is used.',
  },
  SGD: {
    code: 'SGD',
    symbol: 'S$',
    label: 'SGD S$',
    name: 'Singapore Dollar',
    minorUnit: 100,
    taxNote: 'Applicable local taxes calculated at checkout',
    settlementNote: 'Displayed & paid in SGD; settled in INR for Indian Razorpay merchant accounts.',
    supportsRecurringNote: 'International card billing subject to Razorpay international activation.',
  },
};

export const CURRENCY_LIST = Object.values(SUPPORTED_CURRENCIES);

const EU_COUNTRY_CODES = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR',
  'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL',
  'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
]);

export function mapCountryToCurrency(countryCode) {
  if (!countryCode || typeof countryCode !== 'string') return 'USD';
  const code = countryCode.trim().toUpperCase();
  if (code === 'IN') return 'INR';
  if (code === 'US') return 'USD';
  if (code === 'GB' || code === 'UK') return 'GBP';
  if (EU_COUNTRY_CODES.has(code)) return 'EUR';
  if (code === 'CA') return 'CAD';
  if (code === 'AU') return 'AUD';
  if (code === 'AE') return 'AED';
  if (code === 'SG') return 'SGD';
  return 'USD';
}

/**
 * Independent regional pricing table (NOT naive runtime FX conversion).
 * Amounts are in major currency units (e.g. 12499 = ₹12,499, 149 = $149).
 */
export const REGIONAL_PRICING_CONFIG = {
  free: {
    id: 'free',
    name: 'Free',
    active: true,
    isPopular: false,
    color: '#0284c7',
    tagline: '0-100 AWS Securiq Score in 3 minutes.',
    features: [
      '1 AWS Account (1 Manual Scan / Month)',
      '0-100 Securiq Score & Top 3 Findings',
      'Full 1-Click Website Security Audit (All Platforms)',
      '1-Click Read-Only CloudFormation Setup',
    ],
    prices: {
      INR: { monthly: 0, annualMonthly: 0, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      USD: { monthly: 0, annualMonthly: 0, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      GBP: { monthly: 0, annualMonthly: 0, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      EUR: { monthly: 0, annualMonthly: 0, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      CAD: { monthly: 0, annualMonthly: 0, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      AUD: { monthly: 0, annualMonthly: 0, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      AED: { monthly: 0, annualMonthly: 0, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      SGD: { monthly: 0, annualMonthly: 0, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
    },
  },
  seed: {
    id: 'seed',
    name: 'Seed',
    active: true,
    isPopular: true,
    color: '#7c3aed',
    tagline: 'Pass enterprise vendor security reviews fast.',
    features: [
      'Up to 3 AWS Accounts + Daily Scheduled Scans',
      'All Seed Top 10 Terraform & CLI Fixes + Verify Fix',
      'Malware & Magecart Skimmer Detection Unlocked',
      'Slack CRITICAL Alerts & Weekly Founder Digest',
      'Unbranded 2-Page Buyer PDF & Questionnaire Auto-Answer',
    ],
    prices: {
      INR: { monthly: 12499, annualMonthly: 9999, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      USD: { monthly: 149, annualMonthly: 119, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      GBP: { monthly: 119, annualMonthly: 95, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      EUR: { monthly: 139, annualMonthly: 109, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      CAD: { monthly: 199, annualMonthly: 159, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      AUD: { monthly: 229, annualMonthly: 179, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      AED: { monthly: 549, annualMonthly: 439, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      SGD: { monthly: 199, annualMonthly: 159, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
    },
  },
  scale: {
    id: 'scale',
    name: 'Scale',
    active: true,
    isPopular: false,
    color: '#2563eb',
    tagline: 'Hosted trust page and 12-month audit evidence.',
    features: [
      'Unlimited AWS Accounts',
      'Live Hosted Trust Page (trust.securiq.co)',
      'GitHub PR Auto-Fixes for Terraform (Upcoming)',
      '12-Month Audit Evidence Export',
      'SOC 2 & CIS AWS v7.1.0 Control Mapping',
    ],
    prices: {
      INR: { monthly: 32999, annualMonthly: 26399, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      USD: { monthly: 399, annualMonthly: 319, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      GBP: { monthly: 319, annualMonthly: 255, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      EUR: { monthly: 369, annualMonthly: 295, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      CAD: { monthly: 539, annualMonthly: 429, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      AUD: { monthly: 599, annualMonthly: 479, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      AED: { monthly: 1469, annualMonthly: 1175, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
      SGD: { monthly: 529, annualMonthly: 425, promoMonthly: null, razorpayPlanIdMonthly: null, razorpayPlanIdAnnual: null },
    },
  },
};

export function formatCurrencyAmount(amount, currencyCode = 'USD') {
  const meta = SUPPORTED_CURRENCIES[currencyCode] || SUPPORTED_CURRENCIES.USD;
  const formatted = Number(amount || 0).toLocaleString('en-US');
  if (meta.code === 'AED') {
    return `${meta.symbol} ${formatted}`;
  }
  return `${meta.symbol}${formatted}`;
}

export function getAuthoritativePlanPrice(planId, currencyCode = 'USD', interval = 'monthly') {
  const plan = REGIONAL_PRICING_CONFIG[planId];
  if (!plan || !plan.active) return null;
  const safeCurrency = SUPPORTED_CURRENCIES[currencyCode] ? currencyCode : 'USD';
  const entry = plan.prices[safeCurrency] || plan.prices.USD;
  const meta = SUPPORTED_CURRENCIES[safeCurrency];

  const monthlyBase = entry.promoMonthly ?? entry.monthly;
  const displayPerMonth = interval === 'annual' ? entry.annualMonthly : monthlyBase;
  const totalPayable = interval === 'annual' ? entry.annualMonthly * 12 : monthlyBase;
  const annualSavings =
    monthlyBase > 0 ? Math.max(0, (monthlyBase - entry.annualMonthly) * 12) : 0;
  const savingsPct =
    monthlyBase > 0 ? Math.round(((monthlyBase - entry.annualMonthly) / monthlyBase) * 100) : 0;

  return {
    planId: plan.id,
    planName: plan.name,
    currency: safeCurrency,
    symbol: meta.symbol,
    interval,
    displayPerMonth,
    totalPayable,
    amountMinorUnits: Math.round(totalPayable * meta.minorUnit),
    annualSavings,
    savingsPct,
    taxNote: meta.taxNote,
    settlementNote: meta.settlementNote,
    razorpayPlanId:
      interval === 'annual' ? entry.razorpayPlanIdAnnual : entry.razorpayPlanIdMonthly,
  };
}
