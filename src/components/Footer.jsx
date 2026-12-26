import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import './Footer.css';
import { smoothScrollToSelector, smoothScrollToTop } from '../lib/smoothScroll';
import FooterSecuriqIllustration from './FooterSecuriqIllustration';

export default function Footer({ 
  onOpenModal, 
  onOpenContactModal, 
  onOpenSecurityModal, 
  onOpenFeatureModal,
  onOpenSignInModal,
  onNavigate 
}) {
  const handleNavClick = (e, targetView, selector, slug = null) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(targetView, { skipScroll: !!selector, slug });
    }
    if (selector) {
      setTimeout(() => {
        const elem = document.querySelector(selector);
        if (elem) {
          smoothScrollToSelector(selector, 72);
          elem.classList.add('highlight-target-card');
          setTimeout(() => elem.classList.remove('highlight-target-card'), 2200);
        }
      }, 60);
    } else {
      smoothScrollToTop();
    }
  };

  return (
    <footer className="stunning-footer">
      
      {/* Top Hero CTA Banner */}
      <div className="footer-cta-banner">
        <div className="footer-banner-container">
          <div className="footer-banner-text">
            <h2 className="banner-title">Pass your next security review</h2>
            <p className="banner-subtitle">
              0-100 AWS Securiq Score and 2-page buyer PDF in 3 minutes.
            </p>
          </div>
        </div>
      </div>

      {/* Main 5-Column Navigation Grid */}
      <div className="footer-main-content">
        <div className="footer-grid-container">
          
          {/* Brand Column */}
          <div className="footer-brand-col">
            <button
              type="button"
              className="footer-logo-box border-none bg-transparent p-0 cursor-pointer"
              aria-label="Securiq Home"
              onClick={(e) => handleNavClick(e, 'home', null)}
            >
              <img
                src="/logo.png"
                alt="SECURIQ Logo"
                loading="lazy"
                decoding="async"
                className="footer-logo"
                style={{ height: '42px', width: 'auto', objectFit: 'contain', display: 'block', filter: 'brightness(0) invert(1)' }}
              />
            </button>
            <p className="footer-brand-desc">
              Read-only AWS CSPM, SOC 2 &amp; CIS v7.1.0 scoring, and Terraform HCL fixes for seed-stage SaaS.
            </p>
          </div>

          {/* Column 1: Product */}
          <div className="footer-nav-col">
            <h3 className="footer-col-heading">Product</h3>
            <ul className="footer-links-list">
              <li><a href="/product" onClick={(e) => handleNavClick(e, 'product-overview', null)}>Platform Overview</a></li>
              <li><a href="/product/cloud-security" onClick={(e) => handleNavClick(e, 'product-cloud-security', null)}>Cloud Security</a></li>
              <li><a href="/product/security-scanning" onClick={(e) => handleNavClick(e, 'product-security-scanning', null)}>Security Scanning</a></li>
              <li><a href="/product/compliance" onClick={(e) => handleNavClick(e, 'product-compliance', null)}>Compliance</a></li>
              <li><a href="/pricing" onClick={(e) => handleNavClick(e, 'pricing', null)}>Pricing</a></li>
            </ul>
          </div>

          {/* Column 2: Security & Trust */}
          <div className="footer-nav-col">
            <h3 className="footer-col-heading">Security &amp; Trust</h3>
            <ul className="footer-links-list">
              <li><a href="/company/security" onClick={(e) => handleNavClick(e, 'company-security', '#security-overview')}>Security Overview</a></li>
              <li><a href="/legal" onClick={(e) => handleNavClick(e, 'legal-center', null)}>Legal Centre (31 Policies)</a></li>
              <li><a href="/dpa" onClick={(e) => handleNavClick(e, 'legal-document', null, 'cus-01')}>Data Processing Agreement</a></li>
              <li><a href="/subprocessors" onClick={(e) => handleNavClick(e, 'legal-document', null, 'cus-05')}>Subprocessors</a></li>
              <li><button type="button" className="footer-btn-link" onClick={onOpenSecurityModal}>Report Vulnerability</button></li>
            </ul>
          </div>

          {/* Column 3: Resources */}
          <div className="footer-nav-col">
            <h3 className="footer-col-heading">Resources</h3>
            <ul className="footer-links-list">
              <li><a href="/resources/blog" onClick={(e) => handleNavClick(e, 'resources-blog', null)}>Blog</a></li>
              <li><a href="/resources/documentation" onClick={(e) => handleNavClick(e, 'resources-documentation', null)}>Documentation</a></li>
              <li><a href="/resources/guides" onClick={(e) => handleNavClick(e, 'resources-guides', null)}>Security Guides</a></li>
              <li><a href="/resources/checklists" onClick={(e) => handleNavClick(e, 'resources-checklists', null)}>Security Checklists</a></li>
              <li><a href="/faq" onClick={(e) => handleNavClick(e, 'faq', null)}>FAQ</a></li>
            </ul>
          </div>

          {/* Column 4: Company */}
          <div className="footer-nav-col">
            <h3 className="footer-col-heading">Company</h3>
            <ul className="footer-links-list">
              <li><a href="/company/about" onClick={(e) => handleNavClick(e, 'company-about', null)}>About Securiq</a></li>
              <li><a href="/company/team" onClick={(e) => handleNavClick(e, 'company-team', null)}>Our Team</a></li>
              <li><a href="/company/contact" onClick={(e) => handleNavClick(e, 'company-contact', null)}>Contact</a></li>
              <li><a href="/company/careers" onClick={(e) => handleNavClick(e, 'company-careers', null)}>Careers</a></li>
              <li>
                <button
                  type="button" 
                  className="footer-btn-link highlight-link border-none bg-transparent cursor-pointer"
                  onClick={onOpenSignInModal}
                >
                  Sign In (App)
                </button>
              </li>
            </ul>
          </div>

        </div>
      </div>

      {/* Line-Art Security Illustration */}
      <FooterSecuriqIllustration />

      {/* Bottom Sub-Footer Bar */}
      <div className="footer-bottom-bar">
        <div className="footer-bottom-container">
          <p className="copyright-text">
            © 2026 Securiq Inc. All rights reserved.
          </p>

          <div className="footer-legal-links">
            <a href="/privacy" onClick={(e) => handleNavClick(e, 'legal-document', null, 'leg-01')}>Privacy Policy</a>
            <span className="dot-divider">•</span>
            <a href="/terms" onClick={(e) => handleNavClick(e, 'legal-document', null, 'leg-02')}>Terms of Service</a>
            <span className="dot-divider">•</span>
            <a href="/cookies" onClick={(e) => handleNavClick(e, 'legal-document', null, 'leg-03')}>Cookie Policy</a>
            <span className="dot-divider">•</span>
            <a href="/refund-policy" onClick={(e) => handleNavClick(e, 'legal-document', null, 'leg-06')}>Refund &amp; Cancellation Policy</a>
            <span className="dot-divider">•</span>
            <a href="/disclosure" onClick={(e) => handleNavClick(e, 'legal-document', null, 'cus-08')}>Vulnerability Disclosure</a>
            <span className="dot-divider">•</span>
            <a href="/legal" onClick={(e) => handleNavClick(e, 'legal-center', null)}>Legal Centre</a>
          </div>
        </div>
      </div>

    </footer>
  );
}
