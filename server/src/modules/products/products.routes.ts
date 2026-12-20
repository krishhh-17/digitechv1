import { Router } from 'express';
import { validate } from '../../middleware/validate';
import {
  getPublicProductDetail,
  getPublicProducts,
} from './products.controller';
import {
  listProductsQuerySchema,
  productIdOrSlugParamsSchema,
} from './products.schema';

const router = Router();

router.get('/', validate({ query: listProductsQuerySchema }), getPublicProducts);
router.get(
  '/:idOrSlug',
  validate({ params: productIdOrSlugParamsSchema }),
  getPublicProductDetail
);

export const productsRouter = router;
