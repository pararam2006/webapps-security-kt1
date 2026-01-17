import jwt from 'jsonwebtoken';
import { db } from '../db.js';
import logger from '../utils/logger.js';

const secret = process.env.JWT_SECRET || 'default-secret-change-in-production';

export async function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer '))
        return res.status(401).json({ error: 'Missing token' });

    const token = authHeader.split(' ')[1];
    try {
        const payload = jwt.verify(token, secret);
        await db.read();
        if (!db.data.sessions) {
            db.data.sessions = [];
        }
        const session = db.data.sessions.find(s => s.jti === payload.jti && !s.revoked);
        if (!session) throw new Error('Session revoked');

        req.user = { id: payload.sub, role: payload.role };
        next();
    } catch (err) {
        logger.warn(`JWT error: ${err.message}`);
        res.status(401).json({ error: 'Invalid token' });
    }
}
