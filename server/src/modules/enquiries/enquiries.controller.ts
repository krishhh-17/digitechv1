import type { NextFunction, Request, Response } from 'express';
import type { CreateEnquiryBody } from './enquiries.schema';
import { createPublicEnquiry, trackPublicEnquiry } from './enquiries.service';

export async function createEnquiryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await createPublicEnquiry(req.body as CreateEnquiryBody);
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function trackEnquiryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const referenceId = String(req.params.referenceId);
    const email = String(req.query.email ?? '');
    const result = await trackPublicEnquiry(referenceId, email);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
