import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { CheckCircle2, Mail, X } from 'lucide-react';

export default function TrialActivatedModal({ isOpen, onClose, planName = 'Seed', message }) {
  const firedRef = useRef(false);

  useEffect(() => {
    if (isOpen && !firedRef.current) {
      firedRef.current = true;
      confetti({
        particleCount: 85,
        spread: 72,
        origin: { y: 0.52 },
        colors: ['#0f172a', '#0284c7', '#f97316', '#10b981'],
      });
    }
    if (!isOpen) {
      firedRef.current = false;
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="trial-activated-heading"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={18} />
            </button>

            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
              <CheckCircle2 size={30} strokeWidth={2} />
            </div>

            <span className="inline-block rounded-full bg-slate-900 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
              {planName} Plan · 7-Day Free Trial
            </span>

            <h2
              id="trial-activated-heading"
              className="mt-4 text-2xl font-bold tracking-tight text-slate-900"
            >
              Your plan has been activated!
            </h2>

            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              {message ||
                'Please check your registered email for your login credentials and next steps.'}
            </p>

            <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 ring-1 ring-slate-200">
              <Mail size={14} className="shrink-0 text-slate-500" />
              <span>For security, your one-time password is never shown in the browser.</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Done
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
