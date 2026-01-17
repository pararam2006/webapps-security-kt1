import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db, nextId } from '../db.js';
import logger from '../utils/logger.js';
import { loginRateLimiter } from '../middleware/rateLimit.js';
import { sanitize } from '../utils/sanitize.js';

const router = express.Router();
const secret = process.env.JWT_SECRET || 'default-secret-change-in-production';

router.post('/register', async (req, res) => {
    const { username, password, role = 'user' } = req.body;
    if (!username || !password)
        return res.status(400).json({ error: 'Missing fields' });

    const sanitizedUsername = sanitize(username);
    const sanitizedRole = sanitize(role);

    await db.read();
    if (!db.data.users) db.data.users = [];

    if (db.data.users.find(u => u.username === sanitizedUsername))
        return res.status(409).json({ error: 'Username taken' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = { id: nextId(), username: sanitizedUsername, passwordHash, role: sanitizedRole, lastLogin: null };
    db.data.users.push(user);
    await db.write();

    logger.info(`User registered: ${sanitizedUsername}`);
    res.status(201).json({ message: 'Registered' });
});

router.post('/login', loginRateLimiter, async (req, res) => {
    const { username, password } = req.body;
    const sanitizedUsername = sanitize(username);
    
    await db.read();
    if (!db.data.users) db.data.users = [];
    
    const user = db.data.users.find(u => u.username === sanitizedUsername);

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        logger.warn(`Failed login attempt for ${sanitizedUsername}`);
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (!db.data.sessions) {
        db.data.sessions = [];
    }
    db.data.sessions.forEach(s => {
        if (s.sub === user.id) s.revoked = true;
    });

    const jti = `${user.id}-${Date.now()}`;
    const token = jwt.sign(
        { sub: user.id, role: user.role, jti },
        secret,
        { expiresIn: process.env.TOKEN_EXPIRES_IN || '1h' }
    );

    db.data.sessions.push({ jti, sub: user.id, revoked: false });
    await db.write();

    logger.info(`User logged in: ${sanitizedUsername}`);
    res.json({ token });
});

export default router;
