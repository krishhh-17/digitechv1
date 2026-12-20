import type { NextFunction, Request, Response } from 'express';
import type { CreateEnquiryBody } from './enquiries.schema';
import { createPublicEnquiry } from './enquiries.service';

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
