import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../utils/errors.js';
import { authService } from './auth.service.js';
const router = Router();
const credentials = z.object({ email: z.string().email(), password: z.string().min(8) });
router.post('/register', asyncHandler(async (req, res) => { const input = credentials.extend({ name: z.string().min(2) }).parse(req.body); res.status(201).json(await authService.register(input)); }));
router.post('/login', asyncHandler(async (req, res) => { res.json(await authService.login(credentials.parse(req.body))); }));
export default router;
