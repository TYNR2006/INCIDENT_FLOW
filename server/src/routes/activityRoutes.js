import { Router } from 'express';
import { getAllActivity, getIncidentActivity } from '../controllers/activityController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.use(authenticate);

router.get('/', getAllActivity);
router.get('/incident/:incidentId', getIncidentActivity);

export default router;
