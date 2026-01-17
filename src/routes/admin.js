import express from 'express';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

router.get('/admin', authenticate, (req, res) => {
    if (req.user.role !== 'admin')
        return res.status(403).json({ error: 'Forbidden' });

    res.json({ message: 'Welcome to admin panel' });
});

export default router;
