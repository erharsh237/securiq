import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';
import { BLOG_ARTICLES } from '../../data/blogArticles';
import { MOTION_EASE } from '../../lib/motion';
import './BlogPage.css';

const CATEGORIES = ['All', 'AWS Security', 'Compliance', 'Infrastructure'];

function slugifyHeading(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function renderInlineCode(text) {
  if (typeof text !== 'string' || !text.includes('`')) return text;
  const parts = text.split(/`([^`]+)`/g);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <code key={i} className="blog-inline-code">
        {part}
      </code>
    ) : (
      part
    )
  );
}

export function BlogPage({ onNavigate, onOpenModal }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    return BLOG_ARTICLES.filter((article) => {
      const matchesCat = selectedCategory === 'All' || article.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.category.toLowerCase().includes(q) ||
        (article.tags || []).some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [selectedCategory, searchQuery]);

  const featured = BLOG_ARTICLES.find((a) => a.featured) || BLOG_ARTICLES[0];

  return (
    <div className="blog-editorial-wrapper">
      <div className="blog-editorial-container">
        {/* Featured Top Split */}
        <motion.section
          className="blog-featured-split"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: MOTION_EASE }}
        >
          <div className="blog-featured-main">
            <span className="blog-featured-eyebrow">Featured · {featured.cluster}</span>
            <h1 className="blog-featured-title">{featured.title}</h1>
            <span className="blog-featured-meta">
              {featured.readingTime} · {featured.category} · {featured.author}
            </span>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                className="blog-pill-btn"
                onClick={() => onNavigate('resources-blog-post', { slug: featured.slug })}
              >
                Read article
              </button>
              <a
                href="/resources/editorial-policy"
                className="blog-editorial-policy-link"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('resources-editorial-policy');
                }}
              >
                Editorial Policy
              </a>
            </div>
          </div>

          <div
            role="button"
            tabIndex={0}
            className="blog-featured-thumb"
            onClick={() => onNavigate('resources-blog-post', { slug: featured.slug })}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onNavigate('resources-blog-post', { slug: featured.slug });
              }
            }}
          >
            <img
              src={featured.coverImage}
              alt={featured.imageAlt || featured.title}
              loading="eager"
              decoding="async"
              className="blog-thumb-img"
            />
          </div>
        </motion.section>

        {/* Underline Category Tabs & Search */}
        <div className="blog-controls-row">
          <div className="blog-tabs" role="tablist" aria-label="Blog categories">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                className={`blog-tab ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="blog-search-box">
            <Search size={14} className="blog-search-icon" />
            <input
              type="search"
              aria-label="Search blog articles"
              placeholder="Search articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="blog-search-input"
            />
          </div>
        </div>

        {/* Clean Horizontal Article Rows */}
        <div className="blog-index-list">
          {filtered.length === 0 ? (
            <div style={{ padding: '40px 0', color: '#475569', fontSize: '0.95rem' }}>
              No articles matched your search. Try clearing the filter.
            </div>
          ) : (
            filtered.map((article) => (
              <article key={article.slug} className="blog-index-row">
                <div className="blog-row-left">
                  <h2
                    className="blog-row-title"
                    onClick={() => onNavigate('resources-blog-post', { slug: article.slug })}
                  >
                    {article.title}
                  </h2>
                  <span className="blog-row-meta">
                    {article.readingTime} · {article.category} · {article.author}
                  </span>
                  <button
                    type="button"
                    className="blog-pill-btn"
                    onClick={() => onNavigate('resources-blog-post', { slug: article.slug })}
                  >
                    Read more
                  </button>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  className="blog-row-thumb"
                  onClick={() => onNavigate('resources-blog-post', { slug: article.slug })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onNavigate('resources-blog-post', { slug: article.slug });
                    }
                  }}
                >
                  <img
                    src={article.coverImage}
                    alt={article.imageAlt || article.title}
                    loading="lazy"
                    decoding="async"
                    className="blog-thumb-img"
                  />
                </div>
              </article>
            ))
          )}
        </div>

        {/* Bottom CTA Card */}
        <section className="blog-bottom-cta">
          <h2>Ready to benchmark your AWS security posture?</h2>
          <p>
            Connect read-only via CloudFormation in 3 minutes and get your 0-100 Securiq Score.
          </p>
          <button type="button" className="blog-bottom-btn" onClick={onOpenModal}>
            <span>Get Early Access</span>
            <ArrowRight size={15} />
          </button>
        </section>
      </div>
    </div>
  );
}

export function BlogArticlePage({ slug, onNavigate, onOpenModal }) {
  const article = BLOG_ARTICLES.find((a) => a.slug === slug) || BLOG_ARTICLES[0];
  const related = BLOG_ARTICLES.filter(
    (a) => a.slug !== article.slug && (a.cluster === article.cluster || a.category === article.category)
  )
    .concat(BLOG_ARTICLES.filter((a) => a.slug !== article.slug))
    .filter((item, index, arr) => arr.findIndex((x) => x.slug === item.slug) === index)
    .slice(0, 2);

  return (
    <div className="blog-editorial-wrapper">
      <div className="blog-reader-container">
        {/* Accessible Breadcrumb */}
        <nav aria-label="Breadcrumb" className="blog-breadcrumb">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
            }}
          >
            Home
          </a>
          <ChevronRight size={13} aria-hidden="true" />
          <a
            href="/resources/blog"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('resources-blog');
            }}
          >
            Blog
          </a>
          <ChevronRight size={13} aria-hidden="true" />
          <span aria-current="page">{article.category}</span>
        </nav>

        <button
          type="button"
          className="blog-reader-back"
          onClick={() => onNavigate('resources-blog')}
        >
          <ArrowLeft size={16} />
          <span>Back to Blog</span>
        </button>

        <header>
          <div className="blog-reader-kicker">
            <span>{article.category}</span>
            <span>·</span>
            <span>{article.readingTime}</span>
            {article.cluster && (
              <>
                <span>·</span>
                <span>{article.cluster}</span>
              </>
            )}
          </div>
          <h1 className="blog-reader-title">{article.title}</h1>
          <p className="blog-reader-sub">{article.excerpt}</p>

          <div className="blog-reader-byline">
            <span>
              By <strong>{article.author}</strong>
            </span>
            {article.publishedAt && (
              <span>
                Published <time dateTime={article.publishedAt}>{article.publishedAt}</time>
              </span>
            )}
            {article.updatedAt && (
              <span>
                Updated <time dateTime={article.updatedAt}>{article.updatedAt}</time>
              </span>
            )}
            <a
              href="/resources/editorial-policy"
              className="blog-editorial-policy-link"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('resources-editorial-policy');
              }}
            >
              Editorial Policy
            </a>
          </div>
        </header>

        <figure className="blog-reader-figure">
          <img
            src={article.coverImage}
            alt={article.imageAlt || article.title}
            loading="eager"
            decoding="async"
            className="blog-reader-cover-img"
          />
        </figure>

        {/* AEO / GEO Direct Answer Summary */}
        {article.directAnswer && (
          <aside className="blog-direct-answer" aria-label="Direct summary">
            <div className="blog-direct-answer-label">
              <BookOpen size={14} aria-hidden="true" />
              <span>Summary</span>
            </div>
            <p>{renderInlineCode(article.directAnswer)}</p>
          </aside>
        )}

        {/* Table of Contents */}
        <nav className="blog-toc" aria-label="Table of contents">
          <p className="blog-toc-title">In this article</p>
          <ol className="blog-toc-list">
            {article.sections.map((sec) => {
              const id = slugifyHeading(sec.heading);
              return (
                <li key={id}>
                  <a href={`#${id}`}>{sec.heading}</a>
                </li>
              );
            })}
            {article.faqs?.length > 0 && (
              <li>
                <a href="#article-faqs">Frequently Asked Questions</a>
              </li>
            )}
          </ol>
        </nav>

        <article className="blog-reader-article">
          {article.sections.map((sec) => {
            const id = slugifyHeading(sec.heading);
            return (
              <section key={sec.heading} id={id} className="blog-reader-section">
                <h2 className="blog-reader-h2">{sec.heading}</h2>
                <p className="blog-reader-p">{renderInlineCode(sec.body)}</p>

                {sec.table && (
                  <div className="blog-table-wrap">
                    <table className="blog-reader-table">
                      {sec.table.caption && <caption>{sec.table.caption}</caption>}
                      <thead>
                        <tr>
                          {sec.table.headers.map((h) => (
                            <th key={h} scope="col">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {sec.table.rows.map((row) => (
                          <tr key={row[0]}>
                            {row.map((cell, cIdx) => (
                              <td key={`${row[0]}-${cIdx}`}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {sec.codeBlock && (
                  <div className="blog-code-wrap">
                    {sec.codeBlock.label && (
                      <div className="blog-code-label">{sec.codeBlock.label}</div>
                    )}
                    <pre className="blog-code-pre">
                      <code>{sec.codeBlock.code}</code>
                    </pre>
                  </div>
                )}

                {sec.checklist && (
                  <ul className="blog-checklist">
                    {sec.checklist.map((item) => (
                      <li key={item}>
                        <CheckCircle2 size={15} className="blog-checklist-icon" aria-hidden="true" />
                        <span>{renderInlineCode(item)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}

          {/* FAQs */}
          {article.faqs?.length > 0 && (
            <section id="article-faqs" className="blog-faqs-section">
              <h2 className="blog-reader-h2">Frequently Asked Questions</h2>
              <div className="blog-faqs-list">
                {article.faqs.map((faq) => (
                  <details key={faq.question} className="blog-faq-item" open>
                    <summary className="blog-faq-q">{faq.question}</summary>
                    <p className="blog-faq-a">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* Contextual Internal Links */}
          {article.internalLinks?.length > 0 && (
            <div className="blog-internal-links">
              <p className="blog-internal-links-title">Related Securiq Resources</p>
              <div className="blog-internal-links-grid">
                {article.internalLinks.map((link) => (
                  <a
                    key={link.view + link.label}
                    href={`/${link.view.replace('-', '/')}`}
                    className="blog-internal-link-chip"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(link.view);
                    }}
                  >
                    <span>{link.label}</span>
                    <ArrowRight size={13} />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* References */}
          {article.references?.length > 0 && (
            <div className="blog-references">
              <p className="blog-references-title">Technical References</p>
              <ul>
                {article.references.map((ref) => (
                  <li key={ref.url}>
                    <a href={ref.url} target="_blank" rel="noopener noreferrer">
                      <span>{ref.label}</span>
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Contextual CTA */}
          <div className="blog-article-cta-box">
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', color: '#0f172a' }}>
                {article.cta?.heading || 'Ready to check your AWS posture?'}
              </h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569' }}>
                {article.cta?.description ||
                  'Connect read-only via CloudFormation in 3 minutes and get your 0-100 Securiq Score.'}
              </p>
            </div>
            <button type="button" className="blog-bottom-btn" onClick={onOpenModal}>
              <span>{article.cta?.buttonLabel || 'Get Early Access'}</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </article>

        <div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#0f172a', margin: '0 0 8px 0' }}>
            Related Reading
          </h2>
          <div className="blog-index-list">
            {related.map((rel) => (
              <div key={rel.slug} className="blog-index-row" style={{ padding: '20px 0' }}>
                <div className="blog-row-left">
                  <h3
                    className="blog-row-title"
                    style={{ fontSize: '1.08rem' }}
                    onClick={() => onNavigate('resources-blog-post', { slug: rel.slug })}
                  >
                    {rel.title}
                  </h3>
                  <span className="blog-row-meta">
                    {rel.readingTime} · {rel.category}
                  </span>
                </div>
                <button
                  type="button"
                  className="blog-pill-btn"
                  onClick={() => onNavigate('resources-blog-post', { slug: rel.slug })}
                >
                  Read more
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function EditorialPolicyPage({ onNavigate, onOpenModal }) {
  return (
    <div className="blog-editorial-wrapper">
      <div className="blog-reader-container">
        <button
          type="button"
          className="blog-reader-back"
          onClick={() => onNavigate('resources-blog')}
        >
          <ArrowLeft size={16} />
          <span>Back to Blog</span>
        </button>

        <header>
          <div className="blog-reader-kicker">
            <span>Securiq Editorial Standards</span>
            <span>·</span>
            <span>Updated 2026-12-13</span>
          </div>
          <h1 className="blog-reader-title">Securiq Technical Editorial Policy</h1>
          <p className="blog-reader-sub">
            How Securiq researches, verifies, and maintains cybersecurity and AWS compliance guidance.
          </p>
        </header>

        <article className="blog-reader-article">
          <section className="blog-reader-section">
            <h2 className="blog-reader-h2">1. Technical Accuracy & Primary Sources</h2>
            <p className="blog-reader-p">
              Every AWS configuration, Terraform HCL snippet, IAM policy, and compliance mapping published by Securiq Engineering is verified against primary documentation—including AWS IAM, S3, EC2, RDS, and CloudTrail documentation, the CIS AWS Foundations Benchmark v7.1.0, and AICPA SOC 2 Trust Services Criteria.
            </p>
          </section>

          <section className="blog-reader-section">
            <h2 className="blog-reader-h2">2. No Fabricated Statistics or Claims</h2>
            <p className="blog-reader-p">
              We do not publish unverified industry statistics, invented customer case studies, or unsupported compliance guarantees. Where Securiq describes automated checks, those descriptions reflect the Seed Top 10 controls implemented in our read-only scanning specification.
            </p>
          </section>

          <section className="blog-reader-section">
            <h2 className="blog-reader-h2">3. Authorship, Reviews & Corrections</h2>
            <p className="blog-reader-p">
              Articles are authored and reviewed by Securiq Engineering. Each article displays its publication and last-modified dates. If an AWS API behavior, CIS benchmark version, or Terraform resource attribute changes, we update the affected guide and its modified timestamp. To report a technical correction, reach out via our Contact page.
            </p>
          </section>

          <div className="blog-article-cta-box">
            <div>
              <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', color: '#0f172a' }}>
                Have a technical question or correction?
              </h3>
              <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569' }}>
                Contact Securiq Engineering or explore our Security &amp; Trust documentation.
              </p>
            </div>
            <button type="button" className="blog-bottom-btn" onClick={onOpenModal}>
              <span>Get Early Access</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </article>
      </div>
    </div>
  );
}
