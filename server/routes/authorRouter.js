import { Router } from 'express';
import { imageUpload } from '../middleware/upload.js';
import { requireAuth, requireLibrarian } from '../middleware/auth.js';
import { listAuthors, getAuthor, createAuthor, updateAuthor, deleteAuthor } from '../controllers/authorController.js';

const router = Router();
router.get('/', listAuthors);
router.get('/:id', getAuthor);
router.post('/', requireAuth, requireLibrarian, imageUpload.single('image'), createAuthor);
router.put('/:id', requireAuth, requireLibrarian, imageUpload.single('image'), updateAuthor);
router.delete('/:id', requireAuth, requireLibrarian, deleteAuthor);

export default router;

