import React, { useState, useMemo } from 'react';
import { Search, ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import PageShell from '../../components/PageShell';
import { BLOG_ARTICLES } from '../../data/blogArticles';

const CATEGORIES = ['All', 'AWS Security', 'Compliance', 'Infrastructure'];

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

  return (
    <PageShell
      title="Securiq Engineering Blog"
      subtitle="Technical briefings on AWS CSPM, read-only IAM architecture, CIS AWS v7.1.0, and SOC 2 readiness for seed-stage SaaS."
      onPrimaryCta={onOpenModal}
    >
      {/* Featured Article */}
      <div className="ps-card" style={{ borderColor: 'rgba(15, 23, 42, 0.16)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '0.8rem', color: '#64748b' }}>
          <span>Featured · {featured.category}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <Clock size={14} /> {featured.readingTime}
          </span>
        </div>
        <h2 style={{ fontSize: '1.45rem', fontWeight: 700, color: '#0f172a', margin: 0 }}>{featured.title}</h2>
        <p className="ps-card-text">{featured.excerpt}</p>
        <div style={{ marginTop: '6px' }}>
          <button
            type="button"
            className="page-shell-btn-secondary"
            onClick={() => onNavigate('resources-blog-post', { slug: featured.slug })}
          >
            <span>Read article</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>

      {/* Filters + Search */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                border: '1px solid rgba(15, 23, 42, 0.12)',
                background: selectedCategory === cat ? '#0f172a' : '#ffffff',
                color: selectedCategory === cat ? '#ffffff' : '#475569',
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', minWidth: '240px' }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
          <input
            type="search"
            aria-label="Search blog articles"
            placeholder="Search articles..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              borderRadius: '8px',
              border: '1px solid rgba(15, 23, 42, 0.14)',
              background: '#ffffff',
              fontSize: '0.875rem',
              color: '#0f172a',
            }}
          />
        </div>
      </div>

      {/* Article Grid */}
      {filtered.length === 0 ? (
        <div className="ps-card">
          <p className="ps-card-text">No articles matched your search. Try clearing the filter.</p>
        </div>
      ) : (
        <div className="ps-grid-2">
          {filtered.map((article) => (
            <article key={article.slug} className="ps-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#64748b' }}>
                <span>{article.category}</span>
                <span>{article.readingTime}</span>
              </div>
              <h3 className="ps-card-title">{article.title}</h3>
              <p className="ps-card-text">{article.excerpt}</p>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: '10px' }}>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{article.author}</span>
                <button
                  type="button"
                  onClick={() => onNavigate('resources-blog-post', { slug: article.slug })}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    background: 'transparent',
                    border: 'none',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    color: '#0f172a',
                    cursor: 'pointer',
                  }}
                >
                  <span>Read</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </PageShell>
  );
}

export function BlogArticlePage({ slug, onNavigate, onOpenModal }) {
  const article = BLOG_ARTICLES.find((a) => a.slug === slug) || BLOG_ARTICLES[0];
  const related = BLOG_ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 2);

  return (
    <PageShell
      title={article.title}
      subtitle={`${article.category} · ${article.readingTime} · By ${article.author}`}
      onPrimaryCta={onOpenModal}
      secondaryCtaLabel="Back to Blog"
      onSecondaryCta={() => onNavigate('resources-blog')}
    >
      <div className="ps-card" style={{ gap: '20px' }}>
        {article.sections.map((sec) => (
          <section key={sec.heading}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, color: '#0f172a', margin: '0 0 8px 0' }}>{sec.heading}</h2>
            <p className="ps-card-text">{sec.body}</p>
          </section>
        ))}
      </div>

      <div>
        <h2 className="ps-section-heading">Related Articles</h2>
        <div className="ps-grid-2">
          {related.map((rel) => (
            <button
              key={rel.slug}
              type="button"
              className="ps-card text-left cursor-pointer"
              onClick={() => onNavigate('resources-blog-post', { slug: rel.slug })}
            >
              <span style={{ fontSize: '0.78rem', color: '#64748b' }}>{rel.category} · {rel.readingTime}</span>
              <h3 className="ps-card-title">{rel.title}</h3>
              <p className="ps-card-text">{rel.excerpt}</p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <button
          type="button"
          className="page-shell-btn-secondary"
          onClick={() => onNavigate('resources-blog')}
        >
          <ArrowLeft size={15} />
          <span>All Articles</span>
        </button>
      </div>
    </PageShell>
  );
}
