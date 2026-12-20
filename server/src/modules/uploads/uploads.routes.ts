import { Router } from 'express';
import { requireAuth } from '../../middleware/auth';
import { uploadSingleImage } from '../../middleware/upload';
import {
  deleteImageHandler,
  uploadImageHandler,
} from './uploads.controller';

const router = Router();

router.use(requireAuth);

router.post('/image', uploadSingleImage, uploadImageHandler);
router.delete('/image', deleteImageHandler);

export const uploadsRouter = router;
