import React, { useRef, useState, useEffect } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BLOG_ARTICLES } from '../data/blogArticles';
import { MOTION_EASE, MOTION_VIEWPORT } from '../lib/motion';
import './LatestBlogsSection.css';

export default function LatestBlogsSection({ onNavigate }) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const { scrollXProgress } = useScroll({
    container: trackRef,
  });
  const smoothProgress = useSpring(scrollXProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const updateBounds = () => {
      const maxScroll = el.scrollWidth - el.clientWidth;
      setCanScrollLeft(el.scrollLeft > 8);
      setCanScrollRight(maxScroll - el.scrollLeft > 8);
    };

    updateBounds();
    el.addEventListener('scroll', updateBounds, { passive: true });
    window.addEventListener('resize', updateBounds, { passive: true });
    return () => {
      el.removeEventListener('scroll', updateBounds);
      window.removeEventListener('resize', updateBounds);
    };
  }, []);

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
        <motion.div
          className="latest-blogs-header"
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={MOTION_VIEWPORT}
          transition={{ duration: 0.55, ease: MOTION_EASE }}
        >
          <h2 className="latest-blogs-title">Latest blogs</h2>
          <motion.a
            href="/resources/blog"
            className="latest-blogs-view-all no-underline"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('resources-blog');
            }}
          >
            View blog
          </motion.a>
        </motion.div>

        <div className="latest-blogs-track" ref={trackRef}>
          {BLOG_ARTICLES.map((article, idx) => (
            <motion.article
              key={article.slug}
              className="latest-blog-card"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.5,
                delay: Math.min(idx * 0.07, 0.35),
                ease: MOTION_EASE,
              }}
              whileHover={{ y: -4 }}
            >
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
                <ChevronRight size={14} className="latest-blog-read-arrow" />
              </a>
            </motion.article>
          ))}
        </div>

        <motion.div
          className="latest-blogs-nav-wrap"
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={MOTION_VIEWPORT}
          transition={{ duration: 0.45, delay: 0.15, ease: MOTION_EASE }}
        >
          <div className="latest-blogs-nav-pill">
            <motion.button
              type="button"
              aria-label="Scroll blogs left"
              className="latest-blogs-nav-btn"
              disabled={!canScrollLeft}
              whileTap={canScrollLeft ? { scale: 0.92 } : undefined}
              onClick={() => handleScroll('left')}
            >
              <ChevronLeft size={16} />
            </motion.button>
            <motion.button
              type="button"
              aria-label="Scroll blogs right"
              className="latest-blogs-nav-btn"
              disabled={!canScrollRight}
              whileTap={canScrollRight ? { scale: 0.92 } : undefined}
              onClick={() => handleScroll('right')}
            >
              <ChevronRight size={16} />
            </motion.button>
          </div>

          <div className="latest-blogs-progress-track" aria-hidden="true">
            <motion.div
              className="latest-blogs-progress-fill"
              style={{ scaleX: smoothProgress }}
            />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
