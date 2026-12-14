import React, { useState, useEffect } from 'react';
import { motion, MotionConfig, useScroll, useSpring } from 'framer-motion';
import { initLenisSmoothScroll, smoothScrollToSelector, smoothScrollToTop } from './lib/smoothScroll';
import { HelmetProvider, Helmet } from 'react-helmet-async';
import Header from './components/Header';
import Footer from './components/Footer';
import SecuriqPipelineHero from './components/SecuriqPipelineHero';
import ValuePropSection from './components/ValuePropSection';
import TimelineSection from './components/TimelineSection';
import FeaturesSection from './components/FeaturesSection';
import WorkflowSection from './components/WorkflowSection';
import PricingPage from './pages/PricingPage';
import LatestBlogsSection from './components/LatestBlogsSection';
import FaqPage from './pages/FaqPage';
import SecurityPage from './pages/SecurityPage';
import TeamPage from './pages/TeamPage';
import AboutPage from './pages/AboutPage';
import {
  ProductOverviewPage,
  CloudSecurityPage,
  SecurityScanningPage,
  RiskManagementPage,
  CompliancePage,
  IntegrationsPage,
} from './pages/product/ProductPages';
import {
  StartupsSolutionPage,
  GrowingBusinessesSolutionPage,
  SecurityTeamsSolutionPage,
  EngineeringTeamsSolutionPage,
} from './pages/solutions/SolutionsPages';
import { BlogPage, BlogArticlePage, EditorialPolicyPage } from './pages/resources/BlogPage';
import DocumentationPage from './pages/resources/DocumentationPage';
import GuidesPage from './pages/resources/GuidesPage';
import ChecklistsPage from './pages/resources/ChecklistsPage';
import ContactCompanyPage from './pages/company/ContactCompanyPage';
import CareersPage from './pages/company/CareersPage';
import LegalCenterPage from './pages/legal/LegalCenterPage';
import LegalDocumentPage from './pages/legal/LegalDocumentPage';
import { AppAuthProvider } from './context/AppAuthContext';
import ConnectPage from './pages/app/ConnectPage';
import DashboardPage from './pages/app/DashboardPage';
import ReportPage from './pages/app/ReportPage';
import { findPolicyByIdOrSlug } from './data/policies';

import EarlyAccessModal from './components/EarlyAccessModal';
import HomeDetailsSection, { HOME_FAQS } from './components/HomeDetailsSection';
import ContactModal from './components/ContactModal';
import SecurityTeamModal from './components/SecurityTeamModal';
import FeatureDetailModal from './components/FeatureDetailModal';
import SignInNoticeModal from './components/SignInNoticeModal';

import { ErrorBoundary } from './components/ui-states/ErrorBoundary';
import NoInternetBanner from './components/ui-states/NoInternetBanner';
import NotFound from './components/ui-states/NotFound';
import {
  LoadingSkeleton,
  SlowNetworkLoading,
  EmptyState,
  PermissionDeniedState,
} from './components/ui-states/UiStateComponents';

import { Cloud, ShieldCheck, Code2 } from 'lucide-react';
import { ROUTE_SEO_META, resolveRouteFromPath, getCanonicalForView } from './config/routes';
import { BLOG_ARTICLES } from './data/blogArticles';
import './App.css';

const FEATURE_MODAL_DATA = {
  'cloud-integrations': {
    title: '1-Click AWS CloudFormation',
    badge: 'READ-ONLY IAM',
    icon: Cloud,
    color: '#0284c7',
    description:
      'Connect your AWS account in under 3 minutes using a 1-click CloudFormation stack with a locked server-side ExternalId and zero static IAM keys.',
    highlights: [
      'AWS-managed SecurityAudit & ViewOnlyAccess policies only',
      'Unique UUIDv4 sts:ExternalId per organization',
      'In-memory STS credentials with 900s (15 min) TTL',
      'Automatically discovers and scans enabled AWS regions',
    ],
  },
  'synthetic-verification': {
    title: 'Verify Fix & Trust Report',
    badge: 'PRE-AUDIT READY',
    icon: ShieldCheck,
    color: '#10b981',
    description:
      'Re-scan individual failing resources on demand with Verify Fix, track your 0-100 Securiq Score, and export an unbranded 2-page Buyer Security Summary PDF.',
    highlights: [
      '1-click Verify Fix re-scans a single resource immediately',
      'Mapped to SOC 2 Trust Services Criteria & CIS AWS v7.1.0',
      'Unbranded 2-page Buyer Security Summary PDF export',
      'Shareable live Trust Link (trust.securiq.co/[org-slug])',
    ],
  },
  'terraform-engine': {
    title: 'Terraform & AWS CLI Fix Engine',
    badge: 'SEED TOP 10',
    icon: Code2,
    color: '#7c3aed',
    description:
      'Every failing Seed Top 10 check includes copy-paste Terraform HCL and AWS CLI remediation snippets dynamically interpolated with your actual resource ARNs.',
    highlights: [
      'Resource-specific Terraform HCL & AWS CLI commands',
      'Covers IAM, S3, EC2, RDS, and CloudTrail top 10 checks',
      'Slack alerts on newly introduced CRITICAL regressions',
      'Zero Security Hub alert fatigue for lean engineering teams',
    ],
  },
};

function ComponentThatThrows() {
  throw new Error('Simulated 500 Component Crash Test');
}

function App() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [earlyAccessPlan, setEarlyAccessPlan] = useState('');
  const openEarlyAccess = (plan = '') => {
    setEarlyAccessPlan(typeof plan === 'string' ? plan : '');
    setIsModalOpen(true);
  };
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isSecurityTeamModalOpen, setIsSecurityTeamModalOpen] = useState(false);
  const [isSignInModalOpen, setIsSignInModalOpen] = useState(false);
  const [activeFeatureKey, setActiveFeatureKey] = useState(null);
  const [routeState, setRouteState] = useState(() => resolveRouteFromPath(window.location.pathname));
  const [theme, setTheme] = useState(() => {
    if (typeof window === 'undefined') return 'light';
    return window.localStorage.getItem('securiq-theme') === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.setAttribute('data-theme', theme);
    window.localStorage.setItem('securiq-theme', theme);
  }, [theme]);

  const handleToggleTheme = (event) => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;

    const x = event?.clientX ?? window.innerWidth - 160;
    const y = event?.clientY ?? 36;
    const maxRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    if (typeof document.startViewTransition === 'function') {
      const transition = document.startViewTransition(() => {
        root.classList.toggle('dark', nextTheme === 'dark');
        root.setAttribute('data-theme', nextTheme);
        setTheme(nextTheme);
      });

      transition.ready.then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${maxRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 550,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          }
        );
      }).catch(() => {});
      return;
    }

    root.classList.add('theme-transitioning');
    setTheme(nextTheme);
    window.setTimeout(() => {
      root.classList.remove('theme-transitioning');
    }, 520);
  };

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    return initLenisSmoothScroll();
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setRouteState(resolveRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (routeState.view === 'pricing' || window.location.hash === '#pricing') {
      const timer = window.setTimeout(() => {
        smoothScrollToSelector('#pricing', 32);
      }, 90);
      return () => window.clearTimeout(timer);
    }
  }, [routeState.view]);

  const handleNavigate = (view, options = {}) => {
    if (view === 'pricing') {
      const wasHome = routeState.view === 'home' || routeState.view === 'pricing';
      setRouteState({ view: 'home', slug: null });
      if (window.location.pathname !== '/' || window.location.hash !== '#pricing') {
        window.history.pushState({}, '', '/#pricing');
      }
      window.setTimeout(
        () => {
          smoothScrollToSelector('#pricing', 32);
        },
        wasHome ? 10 : 180
      );
      return;
    }

    const slug = options.slug || null;
    setRouteState({ view, slug });

    let newPath = '/';
    if (view === 'resources-blog-post' && slug) {
      newPath = `/resources/blog/${slug}`;
    } else if (view === 'legal-document' && slug) {
      newPath = `/legal/${slug}`;
    } else if (ROUTE_SEO_META[view]?.path) {
      newPath = ROUTE_SEO_META[view].path;
    } else if (view !== 'home') {
      newPath = `/${view}`;
    }

    const fullTarget = `${newPath}${options.query || ''}`;
    if (`${window.location.pathname}${window.location.search}` !== fullTarget) {
      window.history.pushState({}, '', fullTarget);
    }
    if (!options.skipScroll) {
      smoothScrollToTop();
    }
  };

  const { view: currentView, slug: currentSlug } = routeState;

  let seoMeta = ROUTE_SEO_META[currentView] || ROUTE_SEO_META.home;
  let activeBlogArticle = null;
  if (currentView === 'resources-blog-post' && currentSlug) {
    const article = BLOG_ARTICLES.find((a) => a.slug === currentSlug);
    if (article) {
      activeBlogArticle = article;
      seoMeta = {
        title: article.seoTitle || `${article.title} | Securiq Blog`,
        description: article.metaDescription || article.excerpt,
      };
    }
  }
  if (currentView === 'legal-document' && currentSlug) {
    const policy = findPolicyByIdOrSlug(currentSlug);
    if (policy) {
      seoMeta = {
        title: `${policy.id}: ${policy.title} | Securiq Legal`,
        description: policy.summary,
      };
    }
  }
  const canonicalUrl = getCanonicalForView(currentView, currentSlug);

  const renderMainContent = () => {
    switch (currentView) {
      case 'product-overview':
        return <ProductOverviewPage onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />;
      case 'product-cloud-security':
        return <CloudSecurityPage onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />;
      case 'product-security-scanning':
        return <SecurityScanningPage onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />;
      case 'product-risk-management':
        return <RiskManagementPage onOpenModal={() => setIsModalOpen(true)} />;
      case 'product-compliance':
        return <CompliancePage onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />;
      case 'product-integrations':
        return <IntegrationsPage onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />;
      case 'solutions-startups':
        return <StartupsSolutionPage onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />;
      case 'solutions-growing':
        return <GrowingBusinessesSolutionPage onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />;
      case 'solutions-security-teams':
        return <SecurityTeamsSolutionPage onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />;
      case 'solutions-engineering-teams':
        return <EngineeringTeamsSolutionPage onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />;
      case 'resources-blog':
        return <BlogPage onNavigate={handleNavigate} onOpenModal={() => setIsModalOpen(true)} />;
      case 'resources-blog-post':
        return <BlogArticlePage slug={currentSlug} onNavigate={handleNavigate} onOpenModal={() => setIsModalOpen(true)} />;
      case 'resources-editorial-policy':
        return <EditorialPolicyPage onNavigate={handleNavigate} onOpenModal={() => setIsModalOpen(true)} />;
      case 'resources-documentation':
        return <DocumentationPage onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />;
      case 'resources-guides':
        return <GuidesPage onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />;
      case 'resources-checklists':
        return <ChecklistsPage onOpenModal={() => setIsModalOpen(true)} />;
      case 'faq':
        return <FaqPage onOpenModal={() => setIsModalOpen(true)} />;
      case 'company-about':
        return <AboutPage onOpenModal={() => setIsModalOpen(true)} onOpenContactModal={() => setIsContactModalOpen(true)} />;
      case 'company-team':
        return <TeamPage onOpenContactModal={() => setIsContactModalOpen(true)} />;
      case 'company-security':
        return <SecurityPage onOpenModal={() => setIsSecurityTeamModalOpen(true)} />;
      case 'company-contact':
        return <ContactCompanyPage onNavigate={handleNavigate} />;
      case 'company-careers':
        return <CareersPage onNavigate={handleNavigate} />;
      case 'legal-center':
        return <LegalCenterPage onNavigate={handleNavigate} onOpenModal={() => setIsModalOpen(true)} />;
      case 'legal-document':
        return <LegalDocumentPage slug={currentSlug} onNavigate={handleNavigate} />;
      case 'app-connect':
        return <ConnectPage onNavigate={handleNavigate} />;
      case 'app-dashboard':
        return <DashboardPage onNavigate={handleNavigate} />;
      case 'app-report':
        return <ReportPage onNavigate={handleNavigate} />;
      case 'app-trust-public':
        return <ReportPage onNavigate={handleNavigate} publicSlug={currentSlug} />;
      case 'pricing':
        return (
          <>
            <SecuriqPipelineHero onOpenModal={() => setIsModalOpen(true)} />
            <ValuePropSection onOpenModal={() => setIsModalOpen(true)} />
            <TimelineSection />
            <FeaturesSection />
            <WorkflowSection />
            <PricingPage onOpenModal={openEarlyAccess} onNavigate={handleNavigate} embedded />
            <HomeDetailsSection onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />
            <LatestBlogsSection onNavigate={handleNavigate} />
          </>
        );
      case '404':
        return <NotFound onGoHome={() => handleNavigate('home')} />;
      case '500':
        return <ComponentThatThrows />;
      case 'empty':
        return (
          <div style={{ paddingTop: '120px', paddingBottom: '80px', maxWidth: '800px', margin: '0 auto' }}>
            <EmptyState
              title="No Active Drift Remediation Logs"
              description="Your cloud infrastructure is 100% compliant with zero pending policy drifts."
              actionText="Back to Overview"
              onAction={() => handleNavigate('home')}
            />
          </div>
        );
      case 'loading':
        return (
          <div style={{ paddingTop: '140px', paddingBottom: '80px', maxWidth: '600px', margin: '0 auto' }}>
            <SlowNetworkLoading />
            <div style={{ marginTop: '40px' }}>
              <LoadingSkeleton lines={4} height={20} />
            </div>
          </div>
        );
      case 'restricted':
        return (
          <div style={{ paddingTop: '120px', paddingBottom: '80px', maxWidth: '800px', margin: '0 auto' }}>
            <PermissionDeniedState
              title="Workspace Settings Restricted"
              description="Administrative IAM role required to modify OIDC secrets or Terraform deployment pipelines."
            />
          </div>
        );
      default:
        return (
          <>
            <SecuriqPipelineHero onOpenModal={() => setIsModalOpen(true)} />
            <ValuePropSection onOpenModal={() => setIsModalOpen(true)} />
            <TimelineSection />
            <FeaturesSection />
            <WorkflowSection />
            <PricingPage onOpenModal={openEarlyAccess} onNavigate={handleNavigate} embedded />
            <HomeDetailsSection onOpenModal={() => setIsModalOpen(true)} onNavigate={handleNavigate} />
            <LatestBlogsSection onNavigate={handleNavigate} />
          </>
        );
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <HelmetProvider>
        <AppAuthProvider>
          <ErrorBoundary>
          <Helmet>
            <title>{seoMeta.title}</title>
            <meta name="description" content={seoMeta.description} />
            <link rel="canonical" href={canonicalUrl} />
            <meta property="og:title" content={seoMeta.title} />
            <meta property="og:description" content={seoMeta.description} />
            <meta property="og:url" content={canonicalUrl} />
            {activeBlogArticle && <meta property="og:type" content="article" />}
            {activeBlogArticle && (
              <meta property="og:image" content={`https://securiq.co${activeBlogArticle.coverImage}`} />
            )}
            {activeBlogArticle?.publishedAt && (
              <meta property="article:published_time" content={activeBlogArticle.publishedAt} />
            )}
            {activeBlogArticle?.updatedAt && (
              <meta property="article:modified_time" content={activeBlogArticle.updatedAt} />
            )}
            <meta name="twitter:title" content={seoMeta.title} />
            <meta name="twitter:description" content={seoMeta.description} />
            {currentView === 'home' && (
              <script type="application/ld+json">
                {JSON.stringify([
                  {
                    '@context': 'https://schema.org',
                    '@type': 'Organization',
                    name: 'Securiq',
                    url: 'https://securiq.co/',
                    logo: 'https://securiq.co/logo.png',
                  },
                  {
                    '@context': 'https://schema.org',
                    '@type': 'WebSite',
                    name: 'Securiq',
                    url: 'https://securiq.co/',
                  },
                  {
                    '@context': 'https://schema.org',
                    '@type': 'SoftwareApplication',
                    name: 'Securiq',
                    url: 'https://securiq.co/',
                    applicationCategory: 'SecurityApplication',
                    operatingSystem: 'AWS Cloud',
                    description:
                      'Automated AWS Cloud Security Posture Management (CSPM) and pre-audit compliance scoring for seed-stage SaaS startups.',
                    offers: [
                      { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'USD' },
                      { '@type': 'Offer', name: 'Seed', price: '149', priceCurrency: 'USD' },
                      { '@type': 'Offer', name: 'Scale', price: '399', priceCurrency: 'USD' },
                    ],
                  },
                  {
                    '@context': 'https://schema.org',
                    '@type': 'FAQPage',
                    mainEntity: HOME_FAQS.map((faq) => ({
                      '@type': 'Question',
                      name: faq.question,
                      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
                    })),
                  },
                ])}
              </script>
            )}
            {activeBlogArticle && (
              <script type="application/ld+json">
                {JSON.stringify([
                  {
                    '@context': 'https://schema.org',
                    '@type': 'BlogPosting',
                    headline: activeBlogArticle.title,
                    description: activeBlogArticle.metaDescription || activeBlogArticle.excerpt,
                    image: `https://securiq.co${activeBlogArticle.coverImage}`,
                    datePublished: activeBlogArticle.publishedAt,
                    dateModified: activeBlogArticle.updatedAt || activeBlogArticle.publishedAt,
                    author: {
                      '@type': 'Organization',
                      name: activeBlogArticle.author,
                      url: 'https://securiq.co/company/about',
                    },
                    publisher: {
                      '@type': 'Organization',
                      name: 'Securiq',
                      url: 'https://securiq.co',
                    },
                    mainEntityOfPage: {
                      '@type': 'WebPage',
                      '@id': canonicalUrl,
                    },
                  },
                  {
                    '@context': 'https://schema.org',
                    '@type': 'BreadcrumbList',
                    itemListElement: [
                      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://securiq.co/' },
                      { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://securiq.co/resources/blog' },
                      { '@type': 'ListItem', position: 3, name: activeBlogArticle.title, item: canonicalUrl },
                    ],
                  },
                  ...(activeBlogArticle.faqs?.length
                    ? [
                        {
                          '@context': 'https://schema.org',
                          '@type': 'FAQPage',
                          mainEntity: activeBlogArticle.faqs.map((faq) => ({
                            '@type': 'Question',
                            name: faq.question,
                            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
                          })),
                        },
                      ]
                    : []),
                ])}
              </script>
            )}
          </Helmet>

          <div className="app-container">
            <motion.div
              aria-hidden="true"
              style={{ scaleX, transformOrigin: '0% 50%' }}
              className="fixed top-0 left-0 right-0 h-[2px] bg-slate-900/80 z-[110] pointer-events-none"
            />

            <NoInternetBanner />

            <Header
              onOpenModal={() => setIsModalOpen(true)}
              onOpenContactModal={() => setIsContactModalOpen(true)}
              onOpenSignInModal={() => setIsSignInModalOpen(true)}
              currentView={currentView}
              onNavigate={handleNavigate}
              theme={theme}
              onToggleTheme={handleToggleTheme}
            />

            <main>{renderMainContent()}</main>

            <Footer
              onOpenModal={() => setIsModalOpen(true)}
              onOpenContactModal={() => setIsContactModalOpen(true)}
              onOpenSecurityModal={() => setIsSecurityTeamModalOpen(true)}
              onOpenFeatureModal={(key) => setActiveFeatureKey(key)}
              onOpenSignInModal={() => setIsSignInModalOpen(true)}
              onNavigate={handleNavigate}
            />

            <EarlyAccessModal
              isOpen={isModalOpen}
              onClose={() => setIsModalOpen(false)}
              initialPlan={earlyAccessPlan}
            />
            <ContactModal isOpen={isContactModalOpen} onClose={() => setIsContactModalOpen(false)} />
            <SecurityTeamModal isOpen={isSecurityTeamModalOpen} onClose={() => setIsSecurityTeamModalOpen(false)} />
            <FeatureDetailModal
              isOpen={!!activeFeatureKey}
              onClose={() => setActiveFeatureKey(null)}
              featureData={activeFeatureKey ? FEATURE_MODAL_DATA[activeFeatureKey] : null}
              onOpenEarlyAccess={() => setIsModalOpen(true)}
            />
            <SignInNoticeModal
              isOpen={isSignInModalOpen}
              onClose={() => setIsSignInModalOpen(false)}
              onOpenEarlyAccess={() => setIsModalOpen(true)}
            />
          </div>
          </ErrorBoundary>
        </AppAuthProvider>
      </HelmetProvider>
    </MotionConfig>
  );
}

export default App;
