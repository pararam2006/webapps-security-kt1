import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import path from 'path';
import { mkdir } from 'fs/promises';

const dbPath = path.resolve(process.cwd(), 'data', 'database.json');
const defaultData = { users: [], sessions: [] };

const adapter = new JSONFile(dbPath);
const db = new Low(adapter, defaultData);

async function init() {
    try {
        await mkdir(path.dirname(dbPath), { recursive: true });
    } catch (err) {
        if (err.code !== 'EEXIST') throw err;
    }
    
    await db.read();
    if (!db.data.sessions) {
        db.data.sessions = [];
        await db.write();
    }
}

function nextId() {
    if (!db.data || !db.data.users) return 1;
    const ids = db.data.users.map(u => u.id);
    return ids.length ? Math.max(...ids) + 1 : 1;
}

init();

export { db, nextId };
