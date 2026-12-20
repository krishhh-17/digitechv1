import { Router, type Request, type Response } from 'express';
import { getDatabaseStatus } from '../../config/db';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const dbStatus = getDatabaseStatus();
  const isConnected = dbStatus === 'connected';

  res.status(isConnected ? 200 : 503).json({
    status: isConnected ? 'ok' : 'degraded',
    db: dbStatus,
    uptime: Math.floor(process.uptime()),
  });
});

export const healthRouter = router;
