import 'dotenv/config';
import cors from 'cors';
import express, { type Request, type Response } from 'express';
import activityRouter from './routes/activity';
import assetsRouter from './routes/assets';
import awsAccountsRouter from './routes/awsAccounts';
import billingRouter from './routes/billing';
import findingsRouter from './routes/findings';
import fixRouter from './routes/fix';
import investigationsRouter from './routes/investigations';
import monitoringRouter from './routes/monitoring';
import organizationsRouter from './routes/organizations';
import reportRouter from './routes/report';
import scanRouter from './routes/scan';
import websiteAuditRouter from './routes/websiteAudit';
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
  for (const localOrigin of ['http://localhost:5173', 'http://localhost:5174', 'http://localhost:6001']) {
    if (!allowedOrigins.includes(localOrigin)) {
      allowedOrigins.push(localOrigin);
    }
  }

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    })
  );

  // Preserve rawBody for Razorpay webhook signature verification in Phase 8
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  app.get('/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'securiq-backend', version: '1.0.0' });
  });

  app.use('/api/organizations', organizationsRouter);
  app.use('/api/aws', awsAccountsRouter);
  app.use('/api/assets', assetsRouter);
  app.use('/api/monitoring', monitoringRouter);
  app.use('/api/investigations', investigationsRouter);
  app.use('/api/activity', activityRouter);
  app.use('/api/billing', billingRouter);
  app.use('/api/scan', scanRouter);
  app.use('/api/findings', findingsRouter);
  app.use('/api/fix', fixRouter);
  app.use('/api/report', reportRouter);
  app.use('/api/website-audit', websiteAuditRouter);

  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 6002);
  const app = createApp();
  startMonitoringOrchestrator();
  app.listen(port, () => {
    console.log(`Securiq backend listening on http://localhost:${port}`);
  });
}
