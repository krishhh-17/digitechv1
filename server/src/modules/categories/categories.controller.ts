import type { NextFunction, Request, Response } from 'express';
import { listPublicCategories } from './categories.service';

export async function getPublicCategories(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const categories = await listPublicCategories();
    res.status(200).json({ categories });
  } catch (err) {
    next(err);
  }
}
