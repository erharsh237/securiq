import { useState, useEffect } from 'react';
import { SUPPORTED_CURRENCIES, mapCountryToCurrency } from '../config/regionalPricing';

const CURRENCY_STORAGE_KEY = 'securiq-currency';
const MANUAL_FLAG_KEY = 'securiq-currency-manual';

/**
 * Fallback timezone-to-country mapping when IP geolocation is unavailable
 * (e.g. local dev without serverless edge headers or blocked external geo APIs).
 */
function inferCountryFromTimezone() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (!tz) return null;
    if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return 'IN';
    if (tz === 'Europe/London') return 'GB';
    if (tz === 'Asia/Dubai') return 'AE';
    if (tz === 'Asia/Singapore') return 'SG';
    if (tz.startsWith('Australia/')) return 'AU';
    if (
      tz === 'America/Toronto' ||
      tz === 'America/Vancouver' ||
      tz === 'America/Montreal' ||
      tz === 'America/Edmonton' ||
      tz === 'America/Winnipeg' ||
      tz === 'America/Halifax'
    ) {
      return 'CA';
    }
    if (tz.startsWith('Europe/')) return 'DE';
    if (tz.startsWith('America/')) return 'US';
  } catch {
    // Ignore Intl errors
  }
  return null;
}

export function useRegionalCurrency() {
  const [currency, setCurrencyState] = useState(() => {
    try {
      const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
      if (saved && SUPPORTED_CURRENCIES[saved]) return saved;
    } catch {
      // Ignore storage errors
    }
    const tzCountry = inferCountryFromTimezone();
    return tzCountry ? mapCountryToCurrency(tzCountry) : 'USD';
  });

  const [detectedCountry, setDetectedCountry] = useState(null);
  const [isManual, setIsManual] = useState(() => {
    try {
      return window.localStorage.getItem(MANUAL_FLAG_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (isManual) return;

    let cancelled = false;

    const applyDetected = (countryCode, explicitCurrency) => {
      if (cancelled) return;
      if (countryCode && countryCode !== 'UNKNOWN') {
        setDetectedCountry(countryCode);
      }
      const mapped =
        explicitCurrency && SUPPORTED_CURRENCIES[explicitCurrency]
          ? explicitCurrency
          : mapCountryToCurrency(countryCode);
      setCurrencyState(mapped);
      try {
        window.localStorage.setItem(CURRENCY_STORAGE_KEY, mapped);
      } catch {
        // Ignore storage errors
      }
    };

    async function detectLocation() {
      // 1. Try server-side Vercel edge geolocation (/api/geo)
      try {
        const res = await fetch('/api/geo', { headers: { Accept: 'application/json' } });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const data = await res.json();
          if (data?.country && data.country !== 'UNKNOWN') {
            applyDetected(data.country, data.currency);
            return;
          }
        }
      } catch {
        // Continue to IP geolocation fallback
      }

      // 2. Fallback to HTTPS IP geolocation when edge headers are absent (e.g. local dev)
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        const geoRes = await fetch('https://api.country.is/', {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        clearTimeout(timer);
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          if (geoData?.country) {
            applyDetected(geoData.country);
            return;
          }
        }
      } catch {
        // Continue to timezone fallback
      }

      // 3. Offline / ad-blocker fallback via system timezone
      const tzCountry = inferCountryFromTimezone();
      if (tzCountry) {
        applyDetected(tzCountry);
      }
    }

    detectLocation();
    return () => {
      cancelled = true;
    };
  }, [isManual]);

  const selectCurrency = (nextCurrency) => {
    if (!SUPPORTED_CURRENCIES[nextCurrency]) return;
    setCurrencyState(nextCurrency);
    setIsManual(true);
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, nextCurrency);
      window.localStorage.setItem(MANUAL_FLAG_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
  };

  return {
    currency,
    selectCurrency,
    detectedCountry,
    isManual,
  };
}
