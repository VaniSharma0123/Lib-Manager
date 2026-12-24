import { Router } from 'express';
import { imageUpload } from '../middleware/upload.js';
import { requireAuth, requireLibrarian } from '../middleware/auth.js';
import { listBooks, getBook, createBook, updateBook, deleteBook } from '../controllers/bookController.js';

const router = Router();
router.get('/', listBooks);
router.get('/:id', getBook);
router.post('/', requireAuth, requireLibrarian, imageUpload.single('image'), createBook);
router.put('/:id', requireAuth, requireLibrarian, imageUpload.single('image'), updateBook);
router.delete('/:id', requireAuth, requireLibrarian, deleteBook);

export default router;

