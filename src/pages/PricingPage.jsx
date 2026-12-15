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

  const freeMonthly = getAuthoritativePlanPrice("free", currency, "monthly");
  const freeAnnual = getAuthoritativePlanPrice("free", currency, "annual");
  const seedMonthly = getAuthoritativePlanPrice("seed", currency, "monthly");
  const seedAnnual = getAuthoritativePlanPrice("seed", currency, "annual");
  const scaleMonthly = getAuthoritativePlanPrice("scale", currency, "monthly");
  const scaleAnnual = getAuthoritativePlanPrice("scale", currency, "annual");

  const freeDisplay = isMonthly ? freeMonthly : freeAnnual;
  const seedDisplay = isMonthly ? seedMonthly : seedAnnual;
  const scaleDisplay = isMonthly ? scaleMonthly : scaleAnnual;

  const plans = [
    {
      id: "free",
      name: REGIONAL_PRICING_CONFIG.free.name.toUpperCase(),
      price: String(freeMonthly?.displayPerMonth ?? 0),
      yearlyPrice: String(freeAnnual?.displayPerMonth ?? 0),
      period: "month",
      features: REGIONAL_PRICING_CONFIG.free.features,
      description: REGIONAL_PRICING_CONFIG.free.tagline,
      buttonText: "Start Free",
      href: "/pricing",
      isPopular: false,
    },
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
      buttonText: "Select Seed",
      href: "/pricing",
      isPopular: true,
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
      buttonText: "Select Scale",
      href: "/pricing",
      isPopular: false,
    },
  ];

  const handleSelectPlan = (plan) => {
    if (import.meta.env.DEV) {
      const appBase = (import.meta.env.VITE_APP_URL || 'http://localhost:5173').replace(/\/$/, '');
      const target =
        plan.id === 'free'
          ? `${appBase}/signup`
          : `${appBase}/login?plan=${encodeURIComponent(plan.id || 'seed')}`;
      window.location.href = target;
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
                    <th style={{ padding: "14px 18px", color: "#475569" }}>Capability</th>
                    <th style={{ padding: "14px 18px", color: "#0f172a" }}>
                      Free ({formatCurrencyAmount(freeDisplay?.displayPerMonth || 0, currency)}/mo)
                    </th>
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
                    ["AWS Accounts", "1 account", "Up to 3 accounts", "Unlimited"],
                    ["Scan Cadence", "1 manual scan / month", "Daily scheduled", "Daily + on-demand"],
                    ["Securiq Score (0-100)", "Included", "Included", "Included"],
                    ["Seed Top 10 Findings", "Top 3 unlocked", "All unlocked", "All unlocked"],
                    [
                      "Terraform HCL & CLI Fixes",
                      "Top 3 findings",
                      "All findings",
                      "All + GitHub PR auto-fixes",
                    ],
                    ["Slack CRITICAL Alerts", "—", "Included", "Included"],
                    ["2-Page Buyer Security PDF", "—", "Unbranded PDF", "Unbranded PDF"],
                    [
                      "Hosted Trust Page & Audit Evidence",
                      "—",
                      "—",
                      "trust.securiq.co + 12-mo export",
                    ],
                  ].map((row) => (
                    <tr
                      key={row[0]}
                      style={{ borderBottom: "1px solid rgba(15, 23, 42, 0.06)" }}
                    >
                      <td style={{ padding: "12px 18px", fontWeight: 600, color: "#0f172a" }}>
                        {row[0]}
                      </td>
                      <td style={{ padding: "12px 18px", color: "#475569" }}>{row[1]}</td>
                      <td style={{ padding: "12px 18px", color: "#475569" }}>{row[2]}</td>
                      <td style={{ padding: "12px 18px", color: "#475569" }}>{row[3]}</td>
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
