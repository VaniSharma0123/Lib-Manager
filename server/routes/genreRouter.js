import { Router } from 'express';
import { listGenres, createGenre, updateGenre, deleteGenre } from '../controllers/genreController.js';
import { requireAuth, requireLibrarian } from '../middleware/auth.js';

const router = Router();
router.get('/', listGenres);
router.post('/', requireAuth, requireLibrarian, createGenre);
router.put('/:id', requireAuth, requireLibrarian, updateGenre);
router.delete('/:id', requireAuth, requireLibrarian, deleteGenre);

export default router;

