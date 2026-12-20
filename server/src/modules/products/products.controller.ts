import type { NextFunction, Request, Response } from 'express';
import type { ListProductsQuery } from './products.schema';
import {
  getPublicProductByIdOrSlug,
  listPublicProducts,
} from './products.service';

export async function getPublicProducts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as ListProductsQuery;
    const result = await listPublicProducts(query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getPublicProductDetail(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { idOrSlug } = req.params;
    const result = await getPublicProductByIdOrSlug(idOrSlug);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
