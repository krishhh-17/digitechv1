import { Router } from 'express';
import { getPublicCategories } from './categories.controller';

const router = Router();

router.get('/', getPublicCategories);

export const categoriesRouter = router;
