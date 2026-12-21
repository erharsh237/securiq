import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  LayoutGrid,
  Cloud,
  ScanSearch,
  ShieldAlert,
  FileCheck,
  Plug,
  Rocket,
  Building2,
  Shield,
  Code2,
  BookOpen,
  ClipboardCheck,
  HelpCircle,
  FileText,
  Compass,
  Info,
  Users,
  Lock,
  Mail,
  Briefcase,
  Scale,
  Menu,
  X,
  LogIn,
  ArrowRight,
  Sun,
  Moon,
} from 'lucide-react';
import { MOTION_EASE } from '../lib/motion';
import { smoothScrollToSelector, smoothScrollToTop } from '../lib/smoothScroll';
import './Header.css';

export default function Header({
  onOpenModal,
  onOpenContactModal,
  onOpenSignInModal,
  currentView = 'home',
  onNavigate,
  theme = 'light',
  onToggleTheme,
}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [activeMenu, setActiveMenu] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(null);
  const lastScrollY = useRef(0);

  useEffect(() => {
    lastScrollY.current = window.scrollY;
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      setIsScrolled(currentScrollY > 20);

      if (currentScrollY <= 72 || isMobileMenuOpen || activeMenu) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY.current + 4) {
        setIsVisible(false);
      } else if (currentScrollY < lastScrollY.current - 4) {
        setIsVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isMobileMenuOpen, activeMenu]);

  useEffect(() => {
    if (!activeMenu && !isMobileMenuOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveMenu(null);
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeMenu, isMobileMenuOpen]);

  const handleNavClick = (e, targetView, selector = null) => {
    if (e) e.preventDefault();
    setIsMobileMenuOpen(false);
    setActiveMenu(null);
    setMobileExpanded(null);

    if (selector && targetView === currentView) {
      smoothScrollToSelector(selector, 72);
      return;
    }

    if (onNavigate) {
      onNavigate(targetView, { skipScroll: !!selector });
      if (selector) {
        setTimeout(() => smoothScrollToSelector(selector, 72), 70);
      }
    } else {
      smoothScrollToTop();
    }
  };

  const handleAction = (fn) => {
    setIsMobileMenuOpen(false);
    setActiveMenu(null);
    setMobileExpanded(null);
    if (fn) fn();
  };

  const MENUS = {
    product: {
      introTitle: 'Automated AWS CSPM',
      introSubtitle: 'Connect read-only in 3 minutes and get your 0-100 Securiq Score.',
      ctaLabel: 'Platform overview',
      ctaHref: '/product',
      ctaAction: (e) => handleNavClick(e, 'product-overview'),
      groups: [
        {
          label: 'Platform',
          items: [
            {
              title: 'Platform Overview',
              desc: 'Understand the Securiq platform and its capabilities.',
              href: '/product',
              view: 'product-overview',
              icon: LayoutGrid,
            },
            {
              title: 'Cloud Security',
              desc: 'Discover security visibility across your cloud infrastructure.',
              href: '/product/cloud-security',
              view: 'product-cloud-security',
              icon: Cloud,
            },
            {
              title: 'Security Scanning',
              desc: 'Identify security misconfigurations and potential vulnerabilities.',
              href: '/product/security-scanning',
              view: 'product-security-scanning',
              icon: ScanSearch,
            },
          ],
        },
        {
          label: 'Security Capabilities',
          items: [
            {
              title: 'Risk Management',
              desc: 'Identify and prioritise important security findings.',
              href: '/product/risk-management',
              view: 'product-risk-management',
              icon: ShieldAlert,
            },
            {
              title: 'Compliance',
              desc: 'Explore supported compliance frameworks and assessment capabilities.',
              href: '/product/compliance',
              view: 'product-compliance',
              icon: FileCheck,
            },
            {
              title: 'Integrations',
              desc: 'Explore available cloud providers and connected tools.',
              href: '/product/integrations',
              view: 'product-integrations',
              icon: Plug,
            },
          ],
        },
      ],
    },
    solutions: {
      introTitle: 'Built for Lean Teams',
      introSubtitle: 'Pass enterprise vendor security reviews without $10k+/yr overhead.',
      ctaLabel: 'View pricing',
      ctaHref: '/#pricing',
      ctaAction: (e) => handleNavClick(e, 'pricing'),
      groups: [
        {
          label: 'By Organisation',
          items: [
            {
              title: 'For Startups',
              desc: 'Get your 0-100 Securiq Score and 2-page buyer PDF in minutes.',
              href: '/solutions/startups',
              view: 'solutions-startups',
              icon: Rocket,
            },
            {
              title: 'For Growing Businesses',
              desc: 'Scale with multi-account scans and audit-ready reporting.',
              href: '/solutions/growing-businesses',
              view: 'solutions-growing',
              icon: Building2,
            },
          ],
        },
        {
          label: 'By Team',
          items: [
            {
              title: 'Security Teams',
              desc: 'Read-only IAM roles, ExternalId isolation, and SOC 2 posture.',
              href: '/solutions/security-teams',
              view: 'solutions-security-teams',
              icon: Shield,
            },
            {
              title: 'Engineering Teams',
              desc: 'Fix findings fast with Terraform HCL, AWS CLI, and Verify Fix.',
              href: '/solutions/engineering-teams',
              view: 'solutions-engineering-teams',
              icon: Code2,
            },
          ],
        },
      ],
    },
    resources: {
      introTitle: 'Guides & Documentation',
      introSubtitle: 'Technical setup, educational guides, and interactive checklists.',
      ctaLabel: 'Read documentation',
      ctaHref: '/resources/documentation',
      ctaAction: (e) => handleNavClick(e, 'resources-documentation'),
      groups: [
        {
          label: 'Learn & Explore',
          items: [
            {
              title: 'Blog',
              desc: 'Technical briefings on AWS CSPM, IAM, and SOC 2 readiness.',
              href: '/resources/blog',
              view: 'resources-blog',
              icon: FileText,
            },
            {
              title: 'Documentation',
              desc: 'CloudFormation setup, STS AssumeRole, and Seed Top 10 docs.',
              href: '/resources/documentation',
              view: 'resources-documentation',
              icon: BookOpen,
            },
            {
              title: 'Security Guides',
              desc: 'Practical guides on cloud hardening and misconfiguration prevention.',
              href: '/resources/guides',
              view: 'resources-guides',
              icon: Compass,
            },
          ],
        },
        {
          label: 'Tools & Answers',
          items: [
            {
              title: 'Security Checklists',
              desc: 'Interactive AWS, startup, and SOC 2 checklists with .md export.',
              href: '/resources/checklists',
              view: 'resources-checklists',
              icon: ClipboardCheck,
            },
            {
              title: 'FAQ',
              desc: 'Categorized answers on IAM safety, scanning, and pricing.',
              href: '/faq',
              view: 'faq',
              icon: HelpCircle,
            },
            {
              title: 'Legal Centre',
              desc: 'Privacy, Terms, DPA, Subprocessors, and 31 governance policies.',
              href: '/legal',
              view: 'legal-center',
              icon: Scale,
            },
          ],
        },
      ],
    },
    company: {
      introTitle: 'About Securiq',
      introSubtitle: 'Helping seed-stage SaaS teams clear enterprise security reviews.',
      ctaLabel: 'About Securiq',
      ctaHref: '/company/about',
      ctaAction: (e) => handleNavClick(e, 'company-about'),
      groups: [
        {
          label: 'Company',
          items: [
            {
              title: 'About Securiq',
              desc: 'Our mission, product philosophy, and why Securiq exists.',
              href: '/company/about',
              view: 'company-about',
              icon: Info,
            },
            {
              title: 'Our Team',
              desc: 'Meet the founders and engineers building Securiq.',
              href: '/company/team',
              view: 'company-team',
              icon: Users,
            },
            {
              title: 'Security & Trust',
              desc: 'How Securiq protects your AWS metadata with zero static keys.',
              href: '/company/security',
              view: 'company-security',
              icon: Lock,
            },
            {
              title: 'Contact',
              desc: 'Reach our team for product questions or vendor reviews.',
              href: '/company/contact',
              view: 'company-contact',
              icon: Mail,
            },
            {
              title: 'Careers',
              desc: 'Our working philosophy and current hiring status.',
              href: '/company/careers',
              view: 'company-careers',
              icon: Briefcase,
            },
          ],
        },
      ],
    },
  };

  const currentMenuData = activeMenu ? MENUS[activeMenu] : null;

  return (
    <header
      className={`modern-header ${isScrolled ? 'scrolled' : ''} ${!isVisible ? 'header-hidden' : ''}`}
      onMouseLeave={() => setActiveMenu(null)}
    >
      <div className="header-container">
        <a
          href="/"
          className="logo-group no-underline"
          aria-label="Securiq Home"
          onClick={(e) => handleNavClick(e, 'home')}
        >
          <img
            src="/logo.png"
            alt="SECURIQ Logo"
            decoding="async"
            fetchPriority="high"
            style={{ height: '52px', width: 'auto', objectFit: 'contain', display: 'block' }}
          />
        </a>

        {/* Desktop Nav */}
        <nav className="desktop-nav" aria-label="Primary navigation">
          {['product', 'solutions', 'resources', 'company'].map((key) => {
            const label = key.charAt(0).toUpperCase() + key.slice(1);
            const isOpen = activeMenu === key;
            const isActiveSection = currentView.startsWith(key);
            return (
              <div
                key={key}
                className="nav-item"
                onMouseEnter={() => setActiveMenu(key)}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-haspopup="menu"
                  onClick={() => setActiveMenu((prev) => (prev === key ? null : key))}
                  className={`nav-text-link ${isOpen ? 'nav-pill-open' : ''} ${isActiveSection ? 'active-nav' : ''}`}
                >
                  <span>{label}</span>
                  <ChevronDown
                    size={14}
                    strokeWidth={2}
                    style={{
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.18s ease',
                    }}
                  />
                </button>
              </div>
            );
          })}

          <div className="nav-item" onMouseEnter={() => setActiveMenu(null)}>
            <a
              href="/#pricing"
              className="nav-text-link no-underline"
              onClick={(e) => handleNavClick(e, 'pricing')}
            >
              Pricing
            </a>
          </div>
        </nav>

        {/* Right Actions */}
        <div className="header-actions" onMouseEnter={() => setActiveMenu(null)}>
          {onToggleTheme && (
            <button
              type="button"
              onClick={(e) => onToggleTheme(e)}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="btn-ghost-nav flex items-center justify-center p-2"
              style={{ width: '36px', height: '36px', padding: 0 }}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
                  transition={{ duration: 0.18 }}
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                </motion.span>
              </AnimatePresence>
            </button>
          )}
          {(() => {
            const isTestingOrDev =
              import.meta.env.DEV ||
              import.meta.env.VITE_TESTING_MODE === 'true' ||
              (typeof window !== 'undefined' && window.location.hostname === 'testing-98349829348.securiq.co');
            return (
              <button
                type="button"
                className="btn-solid-dark"
                onClick={(e) => {
                  if (isTestingOrDev) {
                    handleNavClick(e, 'home', '#pricing');
                  } else {
                    handleAction(onOpenModal);
                  }
                }}
              >
                {isTestingOrDev ? 'Get Started' : 'Get early access'}
              </button>
            );
          })()}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          className="mobile-hamburger-btn"
          onClick={() => setIsMobileMenuOpen((open) => !open)}
          aria-expanded={isMobileMenuOpen}
          aria-label="Toggle navigation menu"
        >
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Desktop Mega Menu */}
      <AnimatePresence>
        {currentMenuData && (
          <motion.div
            key={activeMenu}
            role="menu"
            aria-label={`${activeMenu} menu`}
            className="mega-submenu-bar"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: MOTION_EASE }}
          >
            <div className="mega-submenu-inner">
              <div className="mega-submenu-intro">
                <p className="mega-submenu-heading">{currentMenuData.introTitle}</p>
                <p className="mega-submenu-sub">{currentMenuData.introSubtitle}</p>
                <a
                  href={currentMenuData.ctaHref}
                  className="mega-submenu-cta no-underline"
                  onClick={currentMenuData.ctaAction}
                >
                  <span>{currentMenuData.ctaLabel}</span>
                  <ArrowRight size={14} />
                </a>
              </div>

              <div className="mega-submenu-divider" aria-hidden="true" />

              <div className="mega-submenu-groups">
                {currentMenuData.groups.map((group) => (
                  <div key={group.label} className="mega-submenu-col">
                    <span className="mega-submenu-label">{group.label}</span>
                    <div className="mega-submenu-links">
                      {group.items.map((item) => {
                        const IconComp = item.icon;
                        const isItemActive = currentView === item.view;
                        return (
                          <a
                            key={item.title}
                            href={item.href}
                            role="menuitem"
                            className={`mega-submenu-link no-underline ${isItemActive ? 'bg-slate-100' : ''}`}
                            onClick={(e) => handleNavClick(e, item.view)}
                          >
                            <span className="mega-link-icon">
                              <IconComp size={17} strokeWidth={1.75} />
                            </span>
                            <span className="mega-link-text">
                              <span className="mega-link-title">{item.title}</span>
                              <span className="mega-link-desc">{item.desc}</span>
                            </span>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            className="mobile-drawer-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <motion.div
              className="mobile-drawer-content"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: MOTION_EASE }}
            >
              {['product', 'solutions', 'resources', 'company'].map((key) => {
                const label = key.charAt(0).toUpperCase() + key.slice(1);
                const isOpen = mobileExpanded === key;
                const items = MENUS[key].groups.flatMap((g) => g.items);

                return (
                  <div key={key} className="mobile-accordion-group">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      className="mobile-accordion-trigger"
                      onClick={() => setMobileExpanded(isOpen ? null : key)}
                    >
                      <span>{label}</span>
                      <ChevronDown
                        size={16}
                        style={{
                          transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.18s ease',
                        }}
                      />
                    </button>

                    {isOpen && (
                      <div className="mobile-accordion-items">
                        {items.map((item) => {
                          const IconComp = item.icon;
                          return (
                            <a
                              key={item.title}
                              href={item.href}
                              className="mobile-sub-item no-underline"
                              onClick={(e) => handleNavClick(e, item.view)}
                            >
                              <IconComp size={16} strokeWidth={1.75} />
                              <span>{item.title}</span>
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              <a
                href="/#pricing"
                className="mobile-nav-item no-underline"
                onClick={(e) => handleNavClick(e, 'pricing')}
              >
                <span>Pricing</span>
              </a>

              <div className="mobile-drawer-divider" />

              <div className="mobile-drawer-actions">
                {onToggleTheme && (
                  <button
                    type="button"
                    className="mobile-btn-secondary"
                    onClick={(e) => onToggleTheme(e)}
                  >
                    {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
                    <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
                  </button>
                )}
                <button
                  type="button"
                  className="mobile-btn-signin"
                  onClick={() => handleAction(onOpenModal)}
                >
                  <span>
                    {(import.meta.env.DEV ||
                      import.meta.env.VITE_TESTING_MODE === 'true' ||
                      (typeof window !== 'undefined' && window.location.hostname === 'testing-98349829348.securiq.co'))
                      ? 'Get Started'
                      : 'Get Early Access'}
                  </span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
