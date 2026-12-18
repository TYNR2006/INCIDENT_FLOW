import { Router } from 'express';
import { addComment, getComments } from '../controllers/commentController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validationMiddleware.js';
import { createCommentSchema } from '../validators/incidentValidator.js';

const router = Router({ mergeParams: true });

router.use(authenticate);

router.get('/', getComments);
router.post('/', validate(createCommentSchema), addComment);

export default router;
