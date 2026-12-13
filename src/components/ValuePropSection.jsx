import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { fadeUpVariants, MOTION_VIEWPORT } from '../lib/motion';
import './ValuePropSection.css';

export default function ValuePropSection({ onOpenModal }) {
  return (
    <section className="value-prop-section">
      <div className="value-prop-container">
        
        {/* Punchy Headline with Smooth Scroll Entrance */}
        <motion.h2 
          className="value-prop-headline"
          variants={fadeUpVariants}
          custom={0}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT}
        >
          Connect AWS in 3 minutes.<br />
          <span className="value-prop-highlight">Get your Securiq Score.</span>
        </motion.h2>

        {/* Supporting Body Text with Staggered Fade-Up */}
        <motion.p 
          className="value-prop-subtext"
          variants={fadeUpVariants}
          custom={0.08}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT}
        >
          Seed Top 10 AWS checks, Terraform HCL fixes, and a SOC 2 buyer PDF.
        </motion.p>

        {/* Materialistic CTA Button with Staggered Entrance */}
        <motion.button 
          className="btn-materialistic" 
          onClick={onOpenModal}
          variants={fadeUpVariants}
          custom={0.16}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT}
        >
          <span>Get Early Access</span>
          <ArrowRight size={18} className="btn-materialistic-arrow" />
        </motion.button>

      </div>
    </section>
  );
}
