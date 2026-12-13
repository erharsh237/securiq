import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Bot, 
  Brain, 
  ShieldAlert, 
  ShieldCheck, 
  RotateCcw, 
  Cloud,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import './FeaturesSection.css';
import { MOTION_EASE, MOTION_VIEWPORT } from '../lib/motion';

const features = [
  {
    id: 'feature-card-cloudformation',
    icon: Cloud,
    title: '1-Click CloudFormation',
    description: 'Read-only AWS IAM role with server-locked ExternalId in under 3 minutes. Zero static keys.',
    badge: 'ZERO-TRUST',
    color: '#0284c7',
  },
  {
    id: 'feature-card-securiq-score',
    icon: ShieldCheck,
    title: '0-100 Securiq Score',
    description: 'Weighted pre-audit AWS compliance score grouped into Critical Blockers and Passing Controls.',
    badge: 'PRE-AUDIT',
    color: '#0055ff',
  },
  {
    id: 'feature-card-seed-top-10',
    icon: ShieldAlert,
    title: 'Seed Top 10 AWS Checks',
    description: 'High-signal checks across IAM, S3, EC2, RDS, and CloudTrail with zero alert fatigue.',
    badge: 'AWS CSPM',
    color: '#f59e0b',
  },
  {
    id: 'feature-card-terraform-cli',
    icon: Bot,
    title: 'Terraform & AWS CLI Fixes',
    description: 'Copy-paste HCL and CLI fixes interpolated with your resource ARNs, plus 1-click Verify Fix.',
    badge: 'REMEDIATION',
    color: '#8b5cf6',
  },
  {
    id: 'feature-card-cis-soc2',
    icon: Brain,
    title: 'SOC 2 & CIS v7.1.0 Mapping',
    description: 'Maps findings to SOC 2 Trust Services Criteria and CIS AWS v7.1.0, outpacing Security Hub v5.0.0.',
    badge: 'COMPLIANCE',
    color: '#10b981',
  },
  {
    id: 'feature-card-trust-report',
    icon: RotateCcw,
    title: '2-Page Buyer Security PDF',
    description: 'Export an unbranded Buyer Security Summary PDF or share a live trust.securiq.co link.',
    badge: 'TRUST REPORT',
    color: '#ef4444',
  },
];

export default function FeaturesSection() {
  const scrollContainerRef = useRef(null);
  const [isPaused, setIsPaused] = useState(false);

  const handleScroll = (direction) => {
    if (!scrollContainerRef.current) return;
    const cardWidth = 380;
    const container = scrollContainerRef.current;

    if (direction === 'left') {
      if (container.scrollLeft <= 10) {
        container.scrollTo({ left: container.scrollWidth, behavior: 'smooth' });
      } else {
        container.scrollBy({ left: -cardWidth, behavior: 'smooth' });
      }
    } else {
      if (container.scrollLeft + container.clientWidth >= container.scrollWidth - 20) {
        container.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        container.scrollBy({ left: cardWidth, behavior: 'smooth' });
      }
    }
  };

  // Auto-scroll every 3.5 seconds
  useEffect(() => {
    if (isPaused) return;

    const interval = setInterval(() => {
      handleScroll('right');
    }, 3500);

    return () => clearInterval(interval);
  }, [isPaused]);

  return (
    <section className="features-section" id="features">
      <div className="features-container">
        
        {/* Centered Header */}
        <div className="features-header-row">
          <motion.div 
            className="features-header-center"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          >
            <h2 className="features-title">AWS CSPM Features</h2>
          </motion.div>
        </div>

        {/* Carousel Wrapper with Left & Right Flanking Navigation Buttons */}
        <motion.div 
          className="carousel-wrapper"
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Left Arrow Button */}
          <button
            type="button"
            className="btn-carousel-nav nav-left" 
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleScroll('left');
            }} 
            aria-label="Scroll left"
          >
            <ChevronLeft size={22} />
          </button>

          {/* Horizontal Carousel Track */}
          <div className="carousel-track" ref={scrollContainerRef}>
            {features.map((item, idx) => {
              const IconComponent = item.icon;

              return (
                <motion.div
                  key={item.title}
                  id={item.id}
                  className="feature-card carousel-card"
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={MOTION_VIEWPORT}
                  transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.25), ease: MOTION_EASE }}
                >
                  <div className="card-header">
                    <div 
                      className="feature-icon-badge"
                      style={{ 
                        background: `${item.color}12`,
                        borderColor: `${item.color}30`
                      }}
                    >
                      <IconComponent size={24} color={item.color} />
                    </div>
                  </div>

                  <div className="card-body">
                    <h3 className="card-title">{item.title}</h3>
                    <p className="card-desc">{item.description}</p>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Right Arrow Button */}
          <button
            type="button"
            className="btn-carousel-nav nav-right" 
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleScroll('right');
            }} 
            aria-label="Scroll right"
          >
            <ChevronRight size={22} />
          </button>
        </motion.div>

      </div>
    </section>
  );
}
