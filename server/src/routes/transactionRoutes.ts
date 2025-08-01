import { Router } from 'express';
import { 
  getTransactions, 
  createTransaction, 
  updateTransaction, 
  deleteTransaction, 
  getStats 
} from '../controllers/transactionController';
import { authenticateToken } from '../middleware/auth';
import { validateRequest, transactionSchema } from '../middleware/validation';

const router = Router();

// Toutes les routes nécessitent une authentification
router.use(authenticateToken);

router.get('/', getTransactions);
router.post('/', validateRequest(transactionSchema), createTransaction);
router.put('/:id', validateRequest(transactionSchema), updateTransaction);
router.delete('/:id', deleteTransaction);
router.get('/stats', getStats);

export default router;