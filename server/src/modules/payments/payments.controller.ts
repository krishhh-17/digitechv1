import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import type {
  CreatePaymentOrderBody,
  SimulateWebhookBody,
} from './payments.schema';
import {
  createPaymentOrder,
  getPaymentStatus,
  getPublicPaymentConfig,
  simulateMockWebhook,
  verifyAndProcessWebhook,
} from './payments.service';

export function getPaymentConfigHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    const config = getPublicPaymentConfig();
    res.status(200).json(config);
  } catch (err) {
    next(err);
  }
}

export async function createPaymentOrderHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await createPaymentOrder(req.body as CreatePaymentOrderBody);
    const { created, ...payload } = result;
    res.status(created ? 201 : 200).json(payload);
  } catch (err) {
    next(err);
  }
}

export async function getPaymentStatusHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const referenceId = String(req.params.referenceId);
    const email = String(req.query.email ?? '');
    const result = await getPaymentStatus(referenceId, email);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function paymentsWebhookHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!Buffer.isBuffer(req.body)) {
      throw new AppError(
        400,
        'INVALID_WEBHOOK_PAYLOAD',
        'Webhook payload must be raw JSON bytes with Content-Type: application/json'
      );
    }

    const signatureHeader = req.header('X-Razorpay-Signature');
    const eventIdHeader = req.header('X-Razorpay-Event-Id');

    const result = await verifyAndProcessWebhook({
      rawBody: req.body,
      signature: signatureHeader,
      eventIdHeader,
    });

    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function simulateWebhookHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await simulateMockWebhook(req.body as SimulateWebhookBody);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
