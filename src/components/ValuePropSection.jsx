import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { fadeUpVariants, MOTION_VIEWPORT } from '../lib/motion';
import './ValuePropSection.css';

export default function ValuePropSection({ onOpenModal }) {
  return (
    <section className="value-prop-section">
      <div className="value-prop-container">
        <motion.h2
          className="value-prop-headline"
          variants={fadeUpVariants}
          custom={0}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT}
        >
          Your cloud changes every day.<br />
          <span className="value-prop-highlight">Does your security keep up?</span>
        </motion.h2>

        <motion.p
          className="value-prop-subtext"
          variants={fadeUpVariants}
          custom={0.08}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT}
        >
          Continuously monitor AWS, investigate exposures, apply Terraform &amp; CLI fixes, and verify remediation—without a dedicated security team.
        </motion.p>

        <motion.button
          className="btn-materialistic"
          onClick={onOpenModal}
          variants={fadeUpVariants}
          custom={0.16}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT}
        >
          <span>Start Securing Your Cloud</span>
          <ArrowRight size={18} className="btn-materialistic-arrow" />
        </motion.button>
      </div>
    </section>
  );
}
