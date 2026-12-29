import type { NextFunction, Request, Response } from 'express';
import {
  convertEnquiryToDeal,
  createActivity,
  createCustomer,
  createDeal,
  deleteActivity,
  deleteCustomer,
  deleteDeal,
  getCrmOverview,
  getCustomerDetail,
  listActivities,
  listCustomers,
  listDeals,
  syncAllEnquiriesToCrm,
  updateActivity,
  updateCustomer,
  updateDeal,
} from './crm.service';
import type {
  ConvertEnquiryBody,
  CreateActivityBody,
  CreateCustomerBody,
  CreateDealBody,
  ListActivitiesQuery,
  ListCustomersQuery,
  ListDealsQuery,
  UpdateActivityBody,
  UpdateCustomerBody,
  UpdateDealBody,
} from './crm.schema';

export async function getCrmOverviewHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await getCrmOverview();
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function syncCrmHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await syncAllEnquiriesToCrm();
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function listCustomersHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await listCustomers(req.query as unknown as ListCustomersQuery);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function getCustomerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await getCustomerDetail(String(req.params.id));
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function createCustomerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await createCustomer(req.body as CreateCustomerBody);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
}

export async function updateCustomerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await updateCustomer(
      String(req.params.id),
      req.body as UpdateCustomerBody
    );
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function deleteCustomerHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await deleteCustomer(String(req.params.id));
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function listDealsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await listDeals(req.query as unknown as ListDealsQuery);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function createDealHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await createDeal(req.body as CreateDealBody, {
      id: req.user!.id,
      name: req.user!.name,
    });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
}

export async function updateDealHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await updateDeal(
      String(req.params.id),
      req.body as UpdateDealBody,
      {
        id: req.user!.id,
        name: req.user!.name,
      }
    );
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function deleteDealHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await deleteDeal(String(req.params.id));
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function listActivitiesHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await listActivities(req.query as unknown as ListActivitiesQuery);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function createActivityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await createActivity(req.body as CreateActivityBody, {
      id: req.user!.id,
      name: req.user!.name,
    });
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
}

export async function updateActivityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await updateActivity(
      String(req.params.id),
      req.body as UpdateActivityBody
    );
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function deleteActivityHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await deleteActivity(String(req.params.id));
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}

export async function convertEnquiryHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await convertEnquiryToDeal(
      String(req.params.id),
      (req.body ?? {}) as ConvertEnquiryBody,
      {
        id: req.user!.id,
        name: req.user!.name,
      }
    );
    res.status(data.created ? 201 : 200).json(data);
  } catch (err) {
    next(err);
  }
}
