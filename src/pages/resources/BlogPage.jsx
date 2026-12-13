import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search, ArrowLeft, ArrowRight } from 'lucide-react';
import { BLOG_ARTICLES } from '../../data/blogArticles';
import { MOTION_EASE } from '../../lib/motion';
import './BlogPage.css';

const CATEGORIES = ['All', 'AWS Security', 'Compliance', 'Infrastructure'];

const THUMB_SNIPPETS = {
  'seed-top-10-aws-checks-for-enterprise-reviews': {
    kicker: 'SEED TOP 10',
    code: 'IAM-01 · S3-01 · EC2-01\nRDS-01 · LOG-01\nScore: 94 / 100',
  },
  'zero-static-keys-aws-cloudformation-externalid': {
    kicker: 'STS ASSUMEROLE',
    code: 'sts:ExternalId: uuid\nDurationSeconds: 900\nStatic Keys: 0',
  },
  'cis-aws-v7-1-0-vs-security-hub-v5': {
    kicker: 'CIS AWS v7.1.0',
    code: 'SOC 2 CC6.1 – CC7.2\n2-Page Buyer PDF\nPre-Audit Ready',
  },
  'terraform-hcl-remediation-for-s3-and-ec2': {
    kicker: 'TERRAFORM HCL',
    code: 'block_public_acls = true\nVerify Fix -> PASS',
  },
};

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
        article.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [selectedCategory, searchQuery]);

  const featured = BLOG_ARTICLES.find((a) => a.featured) || BLOG_ARTICLES[0];
  const featuredThumb = THUMB_SNIPPETS[featured.slug] || { kicker: 'SECURIQ', code: featured.category };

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
            <span className="blog-featured-eyebrow">Featured</span>
            <h1 className="blog-featured-title">{featured.title}</h1>
            <span className="blog-featured-meta">
              {featured.readingTime} · {featured.category} · {featured.author}
            </span>
            <button
              type="button"
              className="blog-pill-btn"
              onClick={() => onNavigate('resources-blog-post', { slug: featured.slug })}
            >
              Read article
            </button>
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
              alt={featured.title}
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
            filtered.map((article) => {
              const thumb = THUMB_SNIPPETS[article.slug] || { kicker: 'SECURIQ', code: article.category };
              return (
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
                      alt={article.title}
                      loading="lazy"
                      decoding="async"
                      className="blog-thumb-img"
                    />
                  </div>
                </article>
              );
            })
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
  const related = BLOG_ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 2);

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
          <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0284c7', marginBottom: '10px' }}>
            {article.category} · {article.readingTime} · {article.author}
          </div>
          <h1 className="blog-reader-title">{article.title}</h1>
          <p className="blog-reader-sub">{article.excerpt}</p>
        </header>

        <article className="blog-reader-article">
          {article.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="blog-reader-h2">{sec.heading}</h2>
              <p className="blog-reader-p">{sec.body}</p>
            </section>
          ))}

          <div style={{ paddingTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#0f172a' }}>
              Ready to check your AWS posture?
            </span>
            <button type="button" className="blog-bottom-btn" onClick={onOpenModal}>
              <span>Get Early Access</span>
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
                  <span className="blog-row-meta">{rel.readingTime} · {rel.category}</span>
                </div>
                <button
                  type="button"
                  className="blog-pill-btn"
                  onClick={() => onNavigate('resources-blog-post', { slug: rel.slug })}
                >
                  Read article
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
