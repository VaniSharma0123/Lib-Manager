import { Router } from 'express';
import { listBorrowals, createBorrowal, closeBorrowal } from '../controllers/borrowalController.js';
import { requireAuth, requireLibrarian } from '../middleware/auth.js';

const router = Router();
router.get('/', requireAuth, listBorrowals);
router.post('/', requireAuth, createBorrowal);
router.patch('/:id/close', requireLibrarian, closeBorrowal);

export default router;

