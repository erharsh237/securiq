import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { fadeUpVariants, MOTION_VIEWPORT } from '../lib/motion';
import './ValuePropSection.css';

const PROBLEM_CARDS = [
  {
    title: 'Infrastructure changes constantly',
    body: 'New resources, IAM permission updates, and storage policy edits can introduce exposures every day.',
  },
  {
    title: 'Security tools produce disconnected findings',
    body: 'Lean engineering teams need to know which findings matter and how affected resources relate.',
  },
  {
    title: 'Fixing security issues takes engineering time',
    body: 'Knowing something is misconfigured is not the same as knowing the exact Terraform or CLI fix.',
  },
  {
    title: 'Security can regress',
    body: 'A previously resolved issue can return after a later deployment or manual console change.',
  },
];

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
          Most small engineering teams do not have a dedicated cloud security engineer continuously investigating every AWS change.
        </motion.p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-left mt-10 mb-10">
          {PROBLEM_CARDS.map((card) => (
            <div
              key={card.title}
              className="rounded-xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] p-5"
            >
              <h3 className="text-sm font-semibold mb-1.5 text-slate-900 dark:text-white">{card.title}</h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">{card.body}</p>
            </div>
          ))}
        </div>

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
