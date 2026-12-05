import { Router } from 'express';
import {
  getReports,
  getReportById,
  createReport,
  updateReport,
  deleteReport,
  getStats,
} from '../controllers/reportController.ts';

const router = Router();

// Dashboard statistics route (must be declared before /:id)
router.get('/stats', getStats);

// RESTful CRUD routes for hazard reports
router.get('/', getReports);
router.get('/:id', getReportById);
router.post('/', createReport);
router.put('/:id', updateReport);
router.delete('/:id', deleteReport);

export default router;
