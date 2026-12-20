import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../middleware/errorHandler';
import type {
  AdminCreateCategoryBody,
  AdminCreateProductBody,
  AdminExportEnquiriesQuery,
  AdminListEnquiriesQuery,
  AdminListProductsQuery,
  AdminUpdateCategoryBody,
  AdminUpdateEnquiryBody,
  AdminUpdateProductBody,
} from './admin.schema';
import {
  createAdminCategory,
  createAdminProduct,
  deleteAdminCategory,
  deleteAdminProduct,
  exportAdminEnquiriesCsv,
  getAdminDashboardData,
  getAdminEnquiryById,
  getAdminProductById,
  listAdminCategories,
  listAdminEnquiries,
  listAdminProducts,
  updateAdminCategory,
  updateAdminEnquiry,
  updateAdminProduct,
} from './admin.service';

export async function getDashboardHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await getAdminDashboardData();
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function listProductsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as AdminListProductsQuery;
    const result = await listAdminProducts(query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function getProductHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getAdminProductById(String(req.params.id));
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function createProductHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await createAdminProduct(
      req.body as AdminCreateProductBody
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateProductHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await updateAdminProduct(
      String(req.params.id),
      req.body as AdminUpdateProductBody
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function deleteProductHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await deleteAdminProduct(String(req.params.id));
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function listCategoriesHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await listAdminCategories();
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function createCategoryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await createAdminCategory(
      req.body as AdminCreateCategoryBody
    );
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateCategoryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await updateAdminCategory(
      String(req.params.id),
      req.body as AdminUpdateCategoryBody
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function deleteCategoryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await deleteAdminCategory(String(req.params.id));
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function listEnquiriesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as AdminListEnquiriesQuery;
    const result = await listAdminEnquiries(query);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function exportEnquiriesCsvHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = req.query as unknown as AdminExportEnquiriesQuery;
    const csv = await exportAdminEnquiriesCsv(query);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="digitech-enquiries.csv"'
    );
    res.status(200).send(csv);
  } catch (err) {
    next(err);
  }
}

export async function getEnquiryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const result = await getAdminEnquiryById(String(req.params.id));
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

export async function updateEnquiryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }

    const result = await updateAdminEnquiry(
      String(req.params.id),
      req.body as AdminUpdateEnquiryBody,
      { id: req.user.id, name: req.user.name }
    );
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}
