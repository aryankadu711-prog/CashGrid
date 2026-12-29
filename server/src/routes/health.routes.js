import { Router } from 'express';
import { getHealth } from '../controllers/health.controller.js';

// A route file only says which URL runs which controller.
export const healthRouter = Router();

healthRouter.get('/', getHealth);
