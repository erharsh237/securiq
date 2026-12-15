# Securiq Marketing Website Audit

**Date:** 2026-12-15  
**Target Domain:** https://securiq.co  
**Repository:** `e:\securiq\securiq` (React 19 + Vite 8 + Tailwind CSS 4 + Framer Motion)

## 1. Current Architecture & Routes
- **Framework:** React 19 SPA (`src/App.jsx`) with client-side route resolution (`src/config/routes.js`), Lenis smooth scrolling (`src/lib/smoothScroll.js`), and `react-helmet-async` SEO metadata.
- **Homepage Sections (in order):**
  1. `SecuriqPipelineHero` (`src/components/SecuriqPipelineHero.tsx` + `src/components/ui/revops-pipeline-hero.tsx`) — Interactive pipeline diagram + headline + CTA.
  2. `ValuePropSection` (`src/components/ValuePropSection.jsx`) — Secondary positioning block + Start Free CTA.
  3. `TimelineSection` (`src/components/TimelineSection.jsx`) — 6-step "How Securiq Works" sequence (`Connect → Scan → Score → Fix → Verify → Report`).
  4. `FeaturesSection` (`src/components/FeaturesSection.jsx`) — Horizontal scrolling feature cards.
  5. `WorkflowSection` (`src/components/WorkflowSection.jsx`) — 6-card Bento grid of engine pillars.
  6. `PricingPage` (`src/pages/PricingPage.jsx`, embedded on home) — Regional multi-currency (INR/USD/GBP/EUR/CAD/AUD/AED/SGD) 3-tier pricing (`Free`, `Seed`, `Scale`) with monthly/annual toggle.
  7. `HomeDetailsSection` (`src/components/HomeDetailsSection.jsx`) — Seed Top 10 AWS Checks, Built For / Security Score / Read-Only Architecture / Compliance cards, FAQ accordion, Final CTA.
  8. `LatestBlogsSection` (`src/components/LatestBlogsSection.jsx`) — Recent technical articles.

## 2. Positioning & Messaging Gaps Identified
1. **CSPM / Score-Only Framing:** Current hero, `ValuePropSection`, `routes.js`, and JSON-LD frame Securiq primarily as "Automated AWS Security Posture Management and pre-audit compliance scoring" rather than **Your Autonomous Cloud Security Engineer** (continuous monitoring, contextual investigation, actionable remediation, fix verification, and regression detection).
2. **Missing Problem Narrative:** No dedicated "The Problem" section explaining why daily cloud changes, disconnected findings, engineering remediation overhead, and security regressions break small teams.
3. **7-Stage Solution Lifecycle Needed:** `TimelineSection` covers 6 CSPM steps; needs expansion/refinement to the 7-stage security engineering workflow (**01. Observe → 02. Detect → 03. Investigate → 04. Recommend → 05. Remediate → 06. Verify → 07. Monitor**) with clear labeling of current vs. planned capabilities.
4. **Comparison Table Missing:** No workflow comparison table contrasting Manual Security Reviews, Basic Security Ratings, and the Securiq Vision.
5. **AI & Investigation Clarity:** Need explicit distinction between **deterministic security checks** (currently implemented) and **AI-assisted investigation & explanation** (grounded in infrastructure evidence, with roadmap items clearly labeled).
6. **Honest Roadmap Labeling:** Multi-cloud (Azure, GCP), event-driven EventBridge ingestion, resource relationship/attack-path investigation, and GitHub PR auto-fixes must be clearly distinguished from currently operational v1.0 AWS Seed Top 10 capabilities.

## 3. Brand & Design Preservation Plan
- **Preserve:** Existing color palette, typography (`Bitcount Grid Double` / `Plus Jakarta Sans` / `JetBrains Mono`), light/dark theme switcher, `Header` & oversized typography `Footer`, `SecuriqPipelineHero` interactive diagram, Bento grid, `PricingPage` multi-currency cards, `HomeDetailsSection` cards/accordions, and `EarlyAccessModal` / dev `:5173` flows.
- **Upgrade:** Copywriting, section hierarchy, problem/comparison storytelling, workflow clarity, FAQ coverage, and SEO/AEO/GEO/AXO metadata.
