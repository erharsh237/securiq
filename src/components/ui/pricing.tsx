"use client";

import * as React from "react";
import { useState, useRef } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Check, Star } from "lucide-react";
import confetti from "canvas-confetti";
import NumberFlow from "@number-flow/react";

export interface PricingPlan {
  id?: string;
  name: string;
  price: string;
  yearlyPrice: string;
  annualTotal?: string;
  annualSavingsText?: string;
  period: string;
  features: string[];
  description: string;
  buttonText: string;
  href: string;
  isPopular: boolean;
}

export interface PricingProps {
  plans: PricingPlan[];
  title?: string;
  description?: string;
  currencyCode?: string;
  isMonthly?: boolean;
  onIntervalChange?: (isMonthly: boolean) => void;
  onSelectPlan?: (plan: PricingPlan) => void;
  renderPlanAction?: (plan: PricingPlan) => React.ReactNode;
  controlsRight?: React.ReactNode;
  savingsPct?: number;
}

export function Pricing({
  plans,
  title = "Simple, Transparent Pricing",
  description = "Choose the plan that works for you\nAll plans include access to our platform and read-only AWS posture checks.",
  currencyCode = "USD",
  isMonthly: controlledIsMonthly,
  onIntervalChange,
  onSelectPlan,
  renderPlanAction,
  controlsRight,
  savingsPct = 20,
}: PricingProps) {
  const [internalIsMonthly, setInternalIsMonthly] = useState(true);
  const isMonthly =
    typeof controlledIsMonthly === "boolean"
      ? controlledIsMonthly
      : internalIsMonthly;

  const isDesktop = useMediaQuery("(min-width: 768px)");
  const switchRef = useRef<HTMLButtonElement>(null);

  const handleToggle = (checked: boolean) => {
    const nextMonthly = !checked;
    if (onIntervalChange) {
      onIntervalChange(nextMonthly);
    } else {
      setInternalIsMonthly(nextMonthly);
    }

    if (checked && switchRef.current) {
      const rect = switchRef.current.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;

      confetti({
        particleCount: 50,
        spread: 60,
        origin: {
          x: x / window.innerWidth,
          y: y / window.innerHeight,
        },
        colors: ["#0f172a", "#0284c7", "#7c3aed", "#10b981"],
        ticks: 200,
        gravity: 1.2,
        decay: 0.94,
        startVelocity: 30,
        shapes: ["circle"],
      });
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center space-y-4 mb-10">
        <h2 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
          {title}
        </h2>
        <p className="text-slate-600 dark:text-slate-400 text-lg whitespace-pre-line max-w-2xl mx-auto">
          {description}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-6 mb-12">
        <div className="inline-flex items-center gap-3">
          <Switch
            ref={switchRef}
            checked={!isMonthly}
            onCheckedChange={handleToggle}
            aria-label="Toggle annual billing"
          />
          <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base">
            Annual billing{" "}
            <span className="text-sky-600 dark:text-sky-400">(Save {savingsPct}%)</span>
          </span>
        </div>

        {controlsRight}
      </div>

      <div
        className={cn(
          "grid grid-cols-1 gap-6 items-stretch",
          plans.length === 2
            ? "md:grid-cols-2 max-w-4xl mx-auto"
            : "md:grid-cols-3"
        )}
      >
        {plans.map((plan, index) => (
          <motion.div
            key={plan.id || plan.name}
            initial={{ y: 32, opacity: 1 }}
            whileInView={
              isDesktop && plans.length > 2
                ? {
                    y: plan.isPopular ? -20 : 0,
                    opacity: 1,
                    x: index === 2 ? -30 : index === 0 ? 30 : 0,
                    scale: index === 0 || index === 2 ? 0.94 : 1.0,
                  }
                : { y: 0, opacity: 1 }
            }
            viewport={{ once: true }}
            transition={{
              duration: 0.7,
              type: "spring",
              stiffness: 120,
              damping: 26,
              delay: 0.08 + index * 0.06,
              opacity: { duration: 0.4 },
            }}
            className={cn(
              "rounded-2xl border p-7 bg-white dark:bg-slate-900/90 text-center lg:flex lg:flex-col lg:justify-between relative shadow-sm",
              plan.isPopular
                ? "border-slate-900 dark:border-slate-300 border-2 shadow-lg"
                : "border-slate-200 dark:border-slate-800",
              "flex flex-col",
              plans.length > 2 && !plan.isPopular && "mt-5 md:mt-5",
              plans.length > 2 && (index === 0 || index === 2 ? "z-0" : "z-10")
            )}
          >
            {plan.isPopular && (
              <div className="absolute top-0 right-0 bg-slate-900 dark:bg-white py-1 px-3 rounded-bl-xl rounded-tr-xl flex items-center">
                <Star className="text-white dark:text-slate-950 h-3.5 w-3.5 fill-current" />
                <span className="text-white dark:text-slate-950 ml-1.5 text-xs font-semibold">
                  Popular
                </span>
              </div>
            )}

            <div className="flex-1 flex flex-col">
              <p className="text-sm font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {plan.name}
              </p>

              <div className="mt-5 flex items-baseline justify-center gap-x-1.5">
                <span className="text-5xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                  <NumberFlow
                    value={
                      isMonthly ? Number(plan.price) : Number(plan.yearlyPrice)
                    }
                    locales={currencyCode === "INR" ? "en-IN" : "en-US"}
                    format={{
                      style: "currency",
                      currency: currencyCode,
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 0,
                    }}
                    transformTiming={{
                      duration: 500,
                      easing: "ease-out",
                    }}
                    willChange
                  />
                </span>
                {plan.period !== "Next 3 months" && (
                  <span className="text-sm font-semibold leading-6 tracking-wide text-slate-500 dark:text-slate-400">
                    / {plan.period}
                  </span>
                )}
              </div>

              <p className="text-xs leading-5 text-slate-500 dark:text-slate-400 mt-1">
                {isMonthly
                  ? "billed monthly"
                  : plan.annualTotal
                    ? `billed ${plan.annualTotal} annually${plan.annualSavingsText ? ` (${plan.annualSavingsText})` : ""}`
                    : "billed annually"}
              </p>

              <ul className="mt-6 gap-2.5 flex flex-col text-sm text-slate-700 dark:text-slate-300">
                {plan.features.map((feature, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <Check className="h-4 w-4 text-slate-900 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
                    <span className="text-left">{feature}</span>
                  </li>
                ))}
              </ul>

              <hr className="w-full my-5 border-slate-200 dark:border-slate-800" />

              {renderPlanAction ? (
                renderPlanAction(plan)
              ) : (
                <button
                  type="button"
                  onClick={() => onSelectPlan?.(plan)}
                  className={cn(
                    buttonVariants({
                      variant: "outline",
                    }),
                    "group relative w-full gap-2 overflow-hidden text-base font-semibold tracking-tight py-2.5 rounded-lg",
                    "transform-gpu transition-all duration-300 ease-out hover:ring-2 hover:ring-slate-900 hover:ring-offset-1 hover:bg-slate-900 hover:text-white cursor-pointer",
                    plan.isPopular
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-900 border-slate-300"
                  )}
                >
                  {plan.buttonText}
                </button>
              )}

              <p className="mt-4 text-xs leading-5 text-slate-500 dark:text-slate-400">
                {plan.description}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
