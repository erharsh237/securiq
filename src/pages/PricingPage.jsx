import React, { useState } from "react";
import { Lock, Globe } from "lucide-react";
import "./PricingPage.css";
import {
  CURRENCY_LIST,
  REGIONAL_PRICING_CONFIG,
  formatCurrencyAmount,
  getAuthoritativePlanPrice,
} from "../config/regionalPricing";
import { useRegionalCurrency } from "../hooks/useRegionalCurrency";
import CheckoutModal from "../components/CheckoutModal";
import { Pricing } from "@/components/ui/pricing";

export default function PricingPage({ onOpenModal, onNavigate, embedded = false }) {
  const { currency, selectCurrency, detectedCountry, isManual } = useRegionalCurrency();
  const [isMonthly, setIsMonthly] = useState(true);
  const [checkoutPlanId, setCheckoutPlanId] = useState(null);

  const interval = isMonthly ? "monthly" : "annual";

  const seedMonthly = getAuthoritativePlanPrice("seed", currency, "monthly");
  const seedAnnual = getAuthoritativePlanPrice("seed", currency, "annual");
  const scaleMonthly = getAuthoritativePlanPrice("scale", currency, "monthly");
  const scaleAnnual = getAuthoritativePlanPrice("scale", currency, "annual");

  const seedDisplay = isMonthly ? seedMonthly : seedAnnual;
  const scaleDisplay = isMonthly ? scaleMonthly : scaleAnnual;

  const plans = [
    {
      id: "seed",
      name: REGIONAL_PRICING_CONFIG.seed.name.toUpperCase(),
      price: String(seedMonthly?.displayPerMonth ?? 149),
      yearlyPrice: String(seedAnnual?.displayPerMonth ?? 119),
      annualTotal: seedAnnual
        ? formatCurrencyAmount(seedAnnual.totalPayable, seedAnnual.currency)
        : undefined,
      annualSavingsText: seedAnnual
        ? `Save ${formatCurrencyAmount(seedAnnual.annualSavings, seedAnnual.currency)}`
        : undefined,
      period: "month",
      features: REGIONAL_PRICING_CONFIG.seed.features,
      description: REGIONAL_PRICING_CONFIG.seed.tagline,
      buttonText: import.meta.env.PROD ? "Get early access" : "Start 7-Day Free Trial",
      href: "/pricing",
      isPopular: false,
    },
    {
      id: "scale",
      name: REGIONAL_PRICING_CONFIG.scale.name.toUpperCase(),
      price: String(scaleMonthly?.displayPerMonth ?? 399),
      yearlyPrice: String(scaleAnnual?.displayPerMonth ?? 319),
      annualTotal: scaleAnnual
        ? formatCurrencyAmount(scaleAnnual.totalPayable, scaleAnnual.currency)
        : undefined,
      annualSavingsText: scaleAnnual
        ? `Save ${formatCurrencyAmount(scaleAnnual.annualSavings, scaleAnnual.currency)}`
        : undefined,
      period: "month",
      features: REGIONAL_PRICING_CONFIG.scale.features,
      description: REGIONAL_PRICING_CONFIG.scale.tagline,
      buttonText: import.meta.env.PROD ? "Get early access" : "Start 7-Day Free Trial",
      href: "/pricing",
      isPopular: true,
    },
  ];

  const handleSelectPlan = (plan) => {
    if (import.meta.env.DEV) {
      const appBase = (import.meta.env.VITE_APP_URL || 'http://localhost:5173').replace(/\/$/, '');
      window.location.href = `${appBase}/signup?plan=${encodeURIComponent(plan.id || 'seed')}`;
      return;
    }
    if (onOpenModal) {
      onOpenModal(plan.id || 'seed');
    }
  };

  return (
    <div
      className="pricing-page-wrapper"
      id="pricing"
      style={
        embedded
          ? { minHeight: "auto", paddingTop: "72px", paddingBottom: "72px" }
          : undefined
      }
    >
      <Pricing
        plans={plans}
        title="AWS CSPM Pricing"
        description={
          "SOC 2 & CIS v7.1.0 readiness for seed startups without $10k+/yr contracts.\nConnect read-only via CloudFormation in under 3 minutes."
        }
        currencyCode={currency}
        isMonthly={isMonthly}
        onIntervalChange={setIsMonthly}
        onSelectPlan={handleSelectPlan}
        savingsPct={seedAnnual?.savingsPct ?? 20}
        controlsRight={
          <div className="currency-selector-wrap">
            <Globe size={15} className="currency-globe-icon" aria-hidden="true" />
            <label htmlFor="pricing-currency-select" className="currency-label">
              Currency:
            </label>
            <select
              id="pricing-currency-select"
              className="currency-select"
              value={currency}
              onChange={(e) => selectCurrency(e.target.value)}
              aria-label="Select billing currency"
            >
              {CURRENCY_LIST.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.code} {item.symbol} — {item.name}
                </option>
              ))}
            </select>
            {!isManual && detectedCountry && detectedCountry !== "UNKNOWN" && (
              <span
                className="currency-detected-note"
                title="Detected from IP region; change anytime"
              >
                Auto ({detectedCountry})
              </span>
            )}
          </div>
        }
      />

      <div className="pricing-page-container" style={{ marginTop: "8px" }}>
        {/* Tax & Settlement Transparency */}
        <div className="pricing-announcement-box">
          <p className="announcement-text">
            <Lock size={16} className="lock-icon" />
            <span>
              {seedDisplay?.taxNote}. {seedDisplay?.settlementNote}
            </span>
          </p>
        </div>

        {!embedded && (
          <div
            style={{
              width: "100%",
              maxWidth: "1040px",
              marginTop: "56px",
              display: "flex",
              flexDirection: "column",
              gap: "20px",
            }}
          >
            <h2
              style={{
                fontSize: "1.5rem",
                fontWeight: 700,
                color: "#0f172a",
                margin: 0,
                textAlign: "center",
              }}
            >
              Plan Comparison ({currency})
            </h2>
            <div
              style={{
                width: "100%",
                overflowX: "auto",
                background: "#ffffff",
                border: "1px solid rgba(15, 23, 42, 0.08)",
                borderRadius: "16px",
              }}
            >
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  textAlign: "left",
                  fontSize: "0.9rem",
                }}
              >
                <thead>
                  <tr
                    style={{
                      background: "#f8fafc",
                      borderBottom: "1px solid rgba(15, 23, 42, 0.08)",
                    }}
                  >
                    <th style={{ padding: "14px 18px", color: "#475569" }}>Feature</th>
                    <th style={{ padding: "14px 18px", color: "#0f172a" }}>
                      Seed ({formatCurrencyAmount(seedDisplay?.displayPerMonth || 0, currency)}/mo)
                    </th>
                    <th style={{ padding: "14px 18px", color: "#0f172a" }}>
                      Scale ({formatCurrencyAmount(scaleDisplay?.displayPerMonth || 0, currency)}/mo)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["AWS accounts", "3", "5"],
                    ["Manual scans", "Yes", "Yes"],
                    ["Automated scans", "No", "Yes"],
                    ["Automatic threat detection", "No", "Yes"],
                    ["Security findings", "Yes", "Yes"],
                    ["Security score", "Yes", "Yes"],
                    ["Assessment history", "Yes", "Yes"],
                    ["Slack notifications", "No", "Yes"],
                    ["Email security alerts", "No", "Yes"],
                    ["In-app notifications", "Basic product notifications", "Security event notifications"],
                    ["API key management", "No", "Yes"],
                    ["REST API (/api/v1)", "No", "Yes"],
                    ["Webhooks", "No", "Yes"],
                    ["Free trial", "7 days", "7 days"],
                  ].map((row) => (
                    <tr
                      key={row[0]}
                      style={{ borderBottom: "1px solid rgba(15, 23, 42, 0.06)" }}
                    >
                      <td style={{ padding: "12px 18px", fontWeight: 600, color: "#0f172a" }}>
                        {row[0]}
                      </td>
                      <td style={{ padding: "12px 18px", color: "#475569" }}>{row[1]}</td>
                      <td style={{ padding: "12px 18px", color: "#0f172a", fontWeight: 500 }}>{row[2]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <CheckoutModal
        isOpen={Boolean(checkoutPlanId)}
        onClose={() => setCheckoutPlanId(null)}
        planId={checkoutPlanId}
        currency={currency}
        interval={interval}
        onFallbackEarlyAccess={onOpenModal}
      />
    </div>
  );
}
