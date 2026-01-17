import express from 'express';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { db } from './db.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';

dotenv.config();

await db.read();

const app = express();

app.use(helmet());
app.use(express.json());

app.use('/auth', authRoutes);
app.use('/', adminRoutes);

app.use((req, res) => {
    res.status(404).json({ error: 'Not found' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
    console.log(`🚀 Auth service listening on http://localhost:${PORT}`)
);
