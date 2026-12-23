import type { NextFunction, Request, Response } from 'express';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/**
 * Layered sliding-window rate limiter for Express API routes.
 * Supports custom key extractors (IP, userId, orgId, API key) and optional shared Upstash Redis.
 */
export function createRateLimiter(options: {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
  keyGenerator?: (req: Request) => string;
}) {
  const applyMemoryLimit = (key: string, now: number, res: Response, next: NextFunction) => {
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      if (buckets.size > 5000) {
        for (const [k, b] of buckets.entries()) {
          if (b.resetAt <= now) buckets.delete(k);
        }
      }
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        code: 'RATE_LIMIT_EXCEEDED',
        error: 'Too many requests. Please slow down and try again shortly.',
      });
    }

    existing.count += 1;
    return next();
  };

  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const customPart = options.keyGenerator ? options.keyGenerator(req) : '';
    const key = customPart ? `${options.keyPrefix}:${customPart}:${ip}` : `${options.keyPrefix}:${ip}`;
    const now = Date.now();

    const redisUrl = (process.env.UPSTASH_REDIS_REST_URL || '').trim();
    const redisToken = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
    if (redisUrl && redisToken) {
      const winBucket = Math.floor(now / options.windowMs);
      const rKey = `sq_rl:${key}:${winBucket}`;
      const ttlSec = Math.max(1, Math.ceil(options.windowMs / 1000));
      return fetch(`${redisUrl.replace(/\/$/, '')}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redisToken}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(1500),
        body: JSON.stringify([
          ['INCR', rKey],
          ['EXPIRE', rKey, String(ttlSec), 'NX'],
        ]),
      })
        .then(async (resp) => {
          if (!resp.ok) return applyMemoryLimit(key, now, res, next);
          const data = (await resp.json()) as Array<{ result?: number }>;
          const count = Number(data?.[0]?.result ?? 1);
          if (count > options.maxRequests) {
            res.setHeader('Retry-After', String(ttlSec));
            return res.status(429).json({
              code: 'RATE_LIMIT_EXCEEDED',
              error: 'Too many requests. Please slow down and try again shortly.',
            });
          }
          return next();
        })
        .catch(() => applyMemoryLimit(key, now, res, next));
    }

    return applyMemoryLimit(key, now, res, next);
  };
}

/**
 * Applies strict API security headers on all backend responses.
 */
export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  res.setHeader('Cache-Control', 'no-store');
  res.removeHeader('X-Powered-By');
  next();
}
