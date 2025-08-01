import { Router } from 'express';
import { getCategories, createCategory, deleteCategory } from '../controllers/categoryController';
import { authenticateToken } from '../middleware/auth';
import { validateRequest, categorySchema } from '../middleware/validation';

const router = Router();

// Toutes les routes nécessitent une authentification
router.use(authenticateToken);

router.get('/', getCategories);
router.post('/', validateRequest(categorySchema), createCategory);
router.delete('/:id', deleteCategory);

export default router;