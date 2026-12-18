import { Router } from 'express';
import { listUsers, updateUserRole } from '../controllers/userController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validationMiddleware.js';
import { updateUserRoleSchema } from '../validators/authValidator.js';

const router = Router();

router.use(authenticate);

router.get('/', listUsers);
router.patch('/:id', authorizeRoles('ADMIN'), validate(updateUserRoleSchema), updateUserRole);

export default router;
