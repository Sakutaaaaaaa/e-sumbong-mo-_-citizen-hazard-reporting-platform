import { Router } from 'express';
import {
  getUsers,
  getAdmins,
  getCitizens,
  getUserById,
  createUser,
  loginUser,
  updateUser,
  deleteUser,
} from '../controllers/userController.ts';

const router = Router();

// Role-specific & auth routes (must be declared before /:id)
router.get('/admins', getAdmins);
router.get('/citizens', getCitizens);
router.post('/register', createUser);
router.post('/login', loginUser);

// RESTful CRUD routes for accounts
router.get('/', getUsers);
router.get('/:id', getUserById);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

export default router;