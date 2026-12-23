import crypto from 'node:crypto';
import 'dotenv/config';
import cors from 'cors';
import express, { type Request, type Response } from 'express';
import { createRateLimiter, securityHeaders } from './middleware/security';
import accountRouter from './routes/account';
import activityRouter from './routes/activity';
import apiKeysRouter from './routes/apiKeys';
import assetsRouter from './routes/assets';
import awsAccountsRouter from './routes/awsAccounts';
import billingRouter from './routes/billing';
import { earlyAccessRouter } from './routes/earlyAccess';
import findingsRouter from './routes/findings';
import fixRouter from './routes/fix';
import investigationsRouter from './routes/investigations';
import monitoringRouter from './routes/monitoring';
import organizationsRouter from './routes/organizations';
import reportRouter from './routes/report';
import scanRouter from './routes/scan';
import trialsRouter from './routes/trials';
import v1ApiRouter from './routes/v1Api';
import webhooksRouter from './routes/webhooks';
import websiteAuditRouter from './routes/websiteAudit';
import workspaceSettingsRouter from './routes/workspaceSettings';
import { startMonitoringOrchestrator } from './monitoring/monitoringOrchestrator';

export function createApp() {
  const app = express();

  const allowedOrigins = (
    process.env.FRONTEND_URL ||
    'http://localhost:5173,http://localhost:5174,http://localhost:6001,https://securiq.co,https://app.securiq.co'
  )
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const localOrigin of ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:6001', 'https://testing-98349829348.securiq.co']) {
    if (!allowedOrigins.includes(localOrigin)) {
      allowedOrigins.push(localOrigin);
    }
  }

  app.disable('x-powered-by');
  app.use(securityHeaders);
  app.use((req: Request, res: Response, next) => {
    const reqId = (req.headers['x-request-id'] as string) || crypto.randomUUID();
    res.setHeader('X-Request-Id', reqId);
    const start = Date.now();
    res.on('finish', () => {
      if (req.path === '/health' && res.statusCode < 400) return;
      const entry = {
        ts: new Date().toISOString(),
        reqId,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Date.now() - start,
      };
      if (res.statusCode >= 500) {
        console.error(JSON.stringify(entry));
      } else if (res.statusCode === 401 || res.statusCode === 403 || res.statusCode === 429) {
        console.warn(JSON.stringify(entry));
      }
    });
    next();
  });

  const apiLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 120,
    keyPrefix: 'api',
  });
  const expensiveOpLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 12,
    keyPrefix: 'scan',
  });

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    })
  );

  // Preserve rawBody for Razorpay webhook signature verification and bound request payload size
  app.use(
    express.json({
      limit: '256kb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  app.get('/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'securiq-backend', version: '1.0.0' });
  });

  app.get('/ready', (_req: Request, res: Response) => {
    const supabaseConfigured = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
    res.status(200).json({
      ok: true,
      ready: true,
      service: 'securiq-backend',
      checks: {
        supabaseConfigured,
        awsIngestionSecretConfigured: Boolean(process.env.SECURIQ_EVENT_INGESTION_SECRET),
      },
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api', (_req: Request, res: Response, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    next();
  });
  app.use('/api', apiLimiter);
  app.use('/api/scan', expensiveOpLimiter);
  app.use('/api/website-audit/scan', expensiveOpLimiter);
  app.use('/api/website-audit/free-scan', expensiveOpLimiter);
  app.use('/api/trials/activate', expensiveOpLimiter);

  app.use('/api/account', accountRouter);
  app.use('/api/organizations', organizationsRouter);
  app.use('/api/aws', awsAccountsRouter);
  app.use('/api/assets', assetsRouter);
  app.use('/api/monitoring', monitoringRouter);
  app.use('/api/investigations', investigationsRouter);
  app.use('/api/activity', activityRouter);
  app.use('/api/billing', billingRouter);
  app.use('/api/early-access', earlyAccessRouter);
  app.use('/api/scan', scanRouter);
  app.use('/api/findings', findingsRouter);
  app.use('/api/fix', fixRouter);
  app.use('/api/report', reportRouter);
  app.use('/api/website-audit', websiteAuditRouter);
  app.use('/api/workspace', workspaceSettingsRouter);
  app.use('/api/api-keys', apiKeysRouter);
  app.use('/api/webhooks', webhooksRouter);
  app.use('/api/trials', trialsRouter);
  app.use('/api/v1', v1ApiRouter);

  // Structured request duration & sanitized global error handler (never leaks stack traces)
  app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: express.NextFunction) => {
    if (err?.type === 'entity.too.large' || err?.status === 413) {
      return res.status(413).json({ error: 'Request payload exceeds 256KB limit.' });
    }
    if (err instanceof SyntaxError || err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Malformed JSON request body.' });
    }
    const status = err?.status && err.status >= 400 && err.status < 600 ? err.status : 500;
    return res.status(status).json({
      error: status >= 500 ? 'Internal server error.' : err.message || 'Request failed.',
    });
  });

  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 6002);
  const app = createApp();
  startMonitoringOrchestrator();
  const server = app.listen(port, () => {
    console.log(`Securiq backend listening on http://localhost:${port}`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down Securiq backend gracefully...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}
