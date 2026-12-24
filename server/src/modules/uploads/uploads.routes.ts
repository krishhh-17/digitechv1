import { Router } from 'express';
import { requireAuth, requireRole } from '../../middleware/auth';
import { uploadSingleImage } from '../../middleware/upload';
import {
  deleteImageHandler,
  uploadImageHandler,
} from './uploads.controller';

const router = Router();

router.use(requireAuth, requireRole('admin', 'editor'));

router.post('/image', uploadSingleImage, uploadImageHandler);
router.delete('/image', deleteImageHandler);

export const uploadsRouter = router;
