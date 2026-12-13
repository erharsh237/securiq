import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BLOG_ARTICLES } from '../data/blogArticles';
import './LatestBlogsSection.css';

export default function LatestBlogsSection({ onNavigate }) {
  const trackRef = useRef(null);

  const handleScroll = (direction) => {
    if (!trackRef.current) return;
    const step = 344;
    trackRef.current.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  return (
    <section className="latest-blogs-section" id="latest-blogs">
      <div className="latest-blogs-container">
        <div className="latest-blogs-header">
          <h2 className="latest-blogs-title">Latest blogs</h2>
          <a
            href="/resources/blog"
            className="latest-blogs-view-all no-underline"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('resources-blog');
            }}
          >
            View blog
          </a>
        </div>

        <div className="latest-blogs-track" ref={trackRef}>
          {BLOG_ARTICLES.map((article) => (
            <article key={article.slug} className="latest-blog-card">
              <a
                href={`/resources/blog/${article.slug}`}
                className="latest-blog-cover no-underline"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('resources-blog-post', { slug: article.slug });
                }}
              >
                <img
                  src={article.coverImage}
                  alt={article.title}
                  loading="lazy"
                  decoding="async"
                  className="latest-blog-cover-img"
                />
              </a>

              <h3 className="latest-blog-card-title">
                <a
                  href={`/resources/blog/${article.slug}`}
                  className="no-underline text-inherit"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('resources-blog-post', { slug: article.slug });
                  }}
                >
                  {article.title}
                </a>
              </h3>

              <div className="latest-blog-meta">
                <span>{article.readingTime}</span>
                <span>{article.category}</span>
              </div>

              <a
                href={`/resources/blog/${article.slug}`}
                className="latest-blog-read no-underline"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('resources-blog-post', { slug: article.slug });
                }}
              >
                <span>Read blog</span>
                <ChevronRight size={14} />
              </a>
            </article>
          ))}
        </div>

        <div className="latest-blogs-nav-wrap">
          <div className="latest-blogs-nav-pill">
            <button
              type="button"
              aria-label="Scroll blogs left"
              className="latest-blogs-nav-btn"
              onClick={() => handleScroll('left')}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              aria-label="Scroll blogs right"
              className="latest-blogs-nav-btn"
              onClick={() => handleScroll('right')}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
