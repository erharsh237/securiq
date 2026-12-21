import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { MOTION_EASE, MOTION_VIEWPORT } from '../lib/motion';
import { isTestingMode } from '../lib/testingMode';
import './PageShell.css';

export default function PageShell({
  title,
  subtitle,
  primaryCtaLabel = isTestingMode() ? 'Get Started' : 'Get Early Access',
  onPrimaryCta,
  secondaryCtaLabel,
  onSecondaryCta,
  children,
}) {
  return (
    <div className="page-shell-wrapper">
      <div className="page-shell-container">
        <motion.header
          className="page-shell-hero"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: MOTION_EASE }}
        >
          <h1 className="page-shell-title">{title}</h1>
          <p className="page-shell-subtitle">{subtitle}</p>
          {(onPrimaryCta || onSecondaryCta) && (
            <div className="page-shell-hero-actions">
              {onPrimaryCta && (
                <button type="button" className="page-shell-btn-primary" onClick={onPrimaryCta}>
                  <span>{primaryCtaLabel}</span>
                  <ArrowRight size={16} />
                </button>
              )}
              {onSecondaryCta && secondaryCtaLabel && (
                <button type="button" className="page-shell-btn-secondary" onClick={onSecondaryCta}>
                  <span>{secondaryCtaLabel}</span>
                </button>
              )}
            </div>
          )}
        </motion.header>

        <motion.div
          className="page-shell-body"
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={MOTION_VIEWPORT}
          transition={{ duration: 0.45, ease: MOTION_EASE }}
        >
          {children}
        </motion.div>
      </div>
    </div>
  );
}
