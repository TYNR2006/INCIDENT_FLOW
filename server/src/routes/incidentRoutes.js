import { Router } from 'express';
import {
  assignIncident,
  createIncident,
  deleteIncident,
  getIncidentById,
  listIncidents,
  updateIncident,
} from '../controllers/incidentController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validationMiddleware.js';
import {
  assignIncidentSchema,
  createIncidentSchema,
  incidentListQuerySchema,
  updateIncidentSchema,
} from '../validators/incidentValidator.js';
import commentRoutes from './commentRoutes.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(incidentListQuerySchema, 'query'), listIncidents);
router.post('/', validate(createIncidentSchema), createIncident);
router.get('/:id', getIncidentById);
router.patch('/:id', validate(updateIncidentSchema), updateIncident);
router.patch(
  '/:id/assign',
  authorizeRoles('ADMIN'),
  validate(assignIncidentSchema),
  assignIncident
);
router.delete('/:id', authorizeRoles('ADMIN'), deleteIncident);

router.use('/:incidentId/comments', commentRoutes);

export default router;
