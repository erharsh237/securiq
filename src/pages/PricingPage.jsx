import React, { useState } from "react";
import { motion } from "framer-motion";
import { Check, ArrowRight, Lock, ShieldCheck, Zap, Building, Globe } from "lucide-react";
import "./PricingPage.css";
import { MOTION_EASE, MOTION_VIEWPORT } from "../lib/motion";
import {
  CURRENCY_LIST,
  REGIONAL_PRICING_CONFIG,
  formatCurrencyAmount,
  getAuthoritativePlanPrice,
} from "../config/regionalPricing";
import { useRegionalCurrency } from "../hooks/useRegionalCurrency";
import CheckoutModal from "../components/CheckoutModal";

const PLAN_META = [
  {
    id: "free",
    icon: Zap,
    isPopular: false,
    color: "#0284c7",
    ctaLabel: "Start Free",
  },
  {
    id: "seed",
    icon: ShieldCheck,
    isPopular: true,
    color: "#7c3aed",
    ctaLabel: "Select Seed",
  },
  {
    id: "scale",
    icon: Building,
    isPopular: false,
    color: "#2563eb",
    ctaLabel: "Select Scale",
  },
];

export default function PricingPage({ onOpenModal, embedded = false }) {
  const { currency, selectCurrency, detectedCountry, isManual } = useRegionalCurrency();
  const [interval, setInterval] = useState("monthly");
  const [checkoutPlanId, setCheckoutPlanId] = useState(null);

  const seedQuote = getAuthoritativePlanPrice("seed", currency, "annual");
  const scaleQuote = getAuthoritativePlanPrice("scale", currency, "annual");
  const freeQuote = getAuthoritativePlanPrice("free", currency, interval);
  const seedDisplayQuote = getAuthoritativePlanPrice("seed", currency, interval);
  const scaleDisplayQuote = getAuthoritativePlanPrice("scale", currency, interval);

  const handlePlanSelect = (planId) => {
    if (planId === "free") {
      if (onOpenModal) onOpenModal();
      return;
    }
    setCheckoutPlanId(planId);
  };

  return (
    <div
      className="pricing-page-wrapper"
      id="pricing"
      style={embedded ? { minHeight: "auto", paddingTop: "88px", paddingBottom: "88px" } : undefined}
    >
      <div className="pricing-page-container">
        <motion.div
          className="pricing-page-header"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        >
          <h1 className="pricing-page-title">AWS CSPM Pricing</h1>
          <p className="pricing-page-subtitle">
            SOC 2 &amp; CIS v7.1.0 readiness for seed startups without $10k+/yr contracts.
          </p>
        </motion.div>

        {/* Billing Interval & Regional Currency Controls */}
        <div className="pricing-controls-bar" role="region" aria-label="Billing and currency options">
          <div className="interval-toggle" role="group" aria-label="Billing interval">
            <button
              type="button"
              className={`interval-btn ${interval === "monthly" ? "active" : ""}`}
              onClick={() => setInterval("monthly")}
              aria-pressed={interval === "monthly"}
            >
              Monthly
            </button>
            <button
              type="button"
              className={`interval-btn ${interval === "annual" ? "active" : ""}`}
              onClick={() => setInterval("annual")}
              aria-pressed={interval === "annual"}
            >
              Annual {seedQuote ? `(Save ${seedQuote.savingsPct}%)` : ""}
            </button>
          </div>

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
              <span className="currency-detected-note" title="Detected from IP region; change anytime">
                Auto ({detectedCountry})
              </span>
            )}
          </div>
        </div>

        {/* 3 Tier Cards Grid */}
        <div className="pricing-cards-grid">
          {PLAN_META.map((meta, idx) => {
            const planConfig = REGIONAL_PRICING_CONFIG[meta.id];
            const quote = getAuthoritativePlanPrice(meta.id, currency, interval);
            if (!planConfig || !planConfig.active || !quote) return null;

            const IconComp = meta.icon;

            return (
              <motion.div
                key={planConfig.id}
                className={`pricing-card-page ${meta.isPopular ? "popular-card" : ""}`}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={MOTION_VIEWPORT}
                transition={{ duration: 0.45, delay: idx * 0.08, ease: MOTION_EASE }}
              >
                <div
                  className="card-top-icon"
                  style={{ background: `${meta.color}12`, borderColor: `${meta.color}25` }}
                >
                  <IconComp size={24} color={meta.color} />
                </div>

                <h2 className="plan-title-page">{planConfig.name}</h2>
                <div className="plan-price-row">
                  <span className="plan-price-amount">
                    {formatCurrencyAmount(quote.displayPerMonth, quote.currency)}
                  </span>
                  <span className="plan-price-period">/mo</span>
                </div>
                {interval === "annual" && quote.totalPayable > 0 && (
                  <p className="plan-annual-note">
                    Billed {formatCurrencyAmount(quote.totalPayable, quote.currency)}/year (Save{" "}
                    {formatCurrencyAmount(quote.annualSavings, quote.currency)})
                  </p>
                )}
                <p className="plan-tagline-page">{planConfig.tagline}</p>

                <div className="plan-divider-page" />

                <ul className="plan-features-page">
                  {planConfig.features.map((feat) => (
                    <li key={feat} className="feature-item-page">
                      <Check size={16} className="check-icon-page" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  className={`btn-plan-cta ${meta.isPopular ? "btn-popular" : ""}`}
                  onClick={() => handlePlanSelect(planConfig.id)}
                >
                  <span>{meta.ctaLabel}</span>
                  <ArrowRight size={16} />
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* Tax & Settlement Transparency */}
        <motion.div
          className="pricing-announcement-box"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={MOTION_VIEWPORT}
          transition={{ duration: 0.5, ease: MOTION_EASE }}
        >
          <p className="announcement-text">
            <Lock size={16} className="lock-icon" />
            <span>
              {seedDisplayQuote?.taxNote}. {seedDisplayQuote?.settlementNote}
            </span>
          </p>
        </motion.div>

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
                      Free ({formatCurrencyAmount(freeQuote?.displayPerMonth || 0, currency)}/mo)
                    </th>
                    <th style={{ padding: "14px 18px", color: "#0f172a" }}>
                      Seed ({formatCurrencyAmount(seedDisplayQuote?.displayPerMonth || 0, currency)}/mo)
                    </th>
                    <th style={{ padding: "14px 18px", color: "#0f172a" }}>
                      Scale ({formatCurrencyAmount(scaleDisplayQuote?.displayPerMonth || 0, currency)}/mo)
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
            {scaleQuote && (
              <p style={{ margin: 0, textAlign: "center", fontSize: "0.82rem", color: "#64748b" }}>
                Annual billing saves {seedQuote?.savingsPct}% on Seed and {scaleQuote.savingsPct}% on Scale.
              </p>
            )}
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
