import express from 'express';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {createServer as createViteServer} from 'vite';

interface CoffeeItem {
  id: number;
  name: string;
  votes: number;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = process.env.DATABASE_PATH || path.join(__dirname, 'brew_battle.db');
const PORT = Number(process.env.PORT || 3000);

const SEED_COFFEES = [
  'Cappuccino',
  'Espresso',
  'Latte',
  'Mocha',
  'Americano',
  'Macchiato',
];

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA busy_timeout = 5000;');
db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    votes INTEGER NOT NULL DEFAULT 0 CHECK (votes >= 0)
  )
`);

const countRow = db.prepare('SELECT COUNT(*) AS count FROM items').get() as {count: number};
if (countRow.count === 0) {
  const insertStmt = db.prepare('INSERT INTO items (name, votes) VALUES (?, 0)');
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const coffee of SEED_COFFEES) {
      insertStmt.run(coffee);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

const listStmt = db.prepare('SELECT id, name, votes FROM items ORDER BY votes DESC, id ASC');
const incrementStmt = db.prepare('UPDATE items SET votes = votes + 1 WHERE id = ?');
const selectByIdStmt = db.prepare('SELECT id, name, votes FROM items WHERE id = ?');

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/health', (_req, res) => {
    try {
      const check = db.prepare('SELECT 1 AS ok').get() as {ok: number} | undefined;
      if (check?.ok === 1) {
        res.status(200).json({status: 'ok', database: 'connected'});
        return;
      }
      res.status(500).json({status: 'error', database: 'unavailable'});
    } catch {
      res.status(500).json({error: 'Database health check failed'});
    }
  });

  app.get('/items', (_req, res) => {
    try {
      const items = listStmt.all() as unknown as CoffeeItem[];
      res.status(200).json(items);
    } catch {
      res.status(500).json({error: 'Failed to retrieve coffee items'});
    }
  });

  app.post('/items/:id/vote', (req, res) => {
    const rawId = req.params.id;
    const itemId = Number(rawId);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      res.status(404).json({error: 'Coffee item not found'});
      return;
    }

    try {
      db.exec('BEGIN IMMEDIATE');
      const result = incrementStmt.run(itemId);
      if (result.changes === 0) {
        db.exec('ROLLBACK');
        res.status(404).json({error: `Coffee item with id ${itemId} not found`});
        return;
      }
      const updated = selectByIdStmt.get(itemId) as unknown as CoffeeItem | undefined;
      db.exec('COMMIT');

      if (!updated) {
        res.status(404).json({error: `Coffee item with id ${itemId} not found`});
        return;
      }

      res.status(200).json(updated);
    } catch {
      try {
        db.exec('ROLLBACK');
      } catch {
        // Ignore rollback failure if no transaction is active
      }
      res.status(500).json({error: 'Failed to record vote in database'});
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BREW BATTLE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
