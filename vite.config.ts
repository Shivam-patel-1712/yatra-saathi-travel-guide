import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const SYNC_FILE = path.resolve(process.cwd(), 'data', 'yatra-sync-db.json');

type SseClient = {
  id: number;
  res: import('node:http').ServerResponse;
};

function readDb(): Record<string, unknown> | null {
  try {
    if (!fs.existsSync(SYNC_FILE)) return null;
    const raw = fs.readFileSync(SYNC_FILE, 'utf8');
    if (!raw.trim()) return null;
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function writeDb(data: Record<string, unknown>) {
  const dir = path.dirname(SYNC_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(SYNC_FILE, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Built-in zero-dependency real-time cross-device sync plugin.
 * Every phone, tablet, and laptop hitting this Vite server shares the exact
 * same persisted database via GET/POST /api/sync and live SSE /api/sync/events.
 */
function yatraLiveSyncPlugin(): Plugin {
  let clients: SseClient[] = [];
  let nextClientId = 1;

  const broadcast = (payload: Record<string, unknown>) => {
    const msg = `data: ${JSON.stringify({ type: 'SYNC_UPDATE', updatedAt: payload.lastSyncedAt, syncVersion: payload.syncVersion })}\n\n`;
    clients = clients.filter((c) => {
      try {
        c.res.write(msg);
        return true;
      } catch {
        return false;
      }
    });
  };

  const attachMiddleware = (middlewares: import('connect').Server) => {
    // Live Server-Sent Events stream for instant mobile -> PC pushes
    middlewares.use('/api/sync/events', (req, res) => {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });
      res.write('data: {"type":"CONNECTED"}\n\n');

      const client: SseClient = { id: nextClientId++, res };
      clients.push(client);

      const keepAlive = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          clearInterval(keepAlive);
        }
      }, 20000);

      req.on('close', () => {
        clearInterval(keepAlive);
        clients = clients.filter((c) => c.id !== client.id);
      });
    });

    // Main GET / POST / DELETE /api/sync endpoint
    middlewares.use('/api/sync', (req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

      if (req.method === 'OPTIONS') {
        res.statusCode = 204;
        res.end();
        return;
      }

      if (req.method === 'GET') {
        const db = readDb();
        res.statusCode = 200;
        res.end(JSON.stringify({ ok: true, state: db, clients: clients.length }));
        return;
      }

      if (req.method === 'DELETE') {
        try {
          if (fs.existsSync(SYNC_FILE)) fs.unlinkSync(SYNC_FILE);
          broadcast({ lastSyncedAt: new Date().toISOString(), syncVersion: Date.now() });
          res.statusCode = 200;
          res.end(JSON.stringify({ ok: true }));
        } catch {
          res.statusCode = 500;
          res.end(JSON.stringify({ ok: false }));
        }
        return;
      }

      if (req.method === 'POST') {
        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(chunk));
        req.on('end', () => {
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            const body = JSON.parse(raw) as { state?: Record<string, unknown> };
            const incoming = body?.state;
            if (!incoming || typeof incoming !== 'object') {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Missing state object' }));
              return;
            }
            const current = readDb();
            const currentVer = typeof current?.syncVersion === 'number' ? current.syncVersion : 0;
            const nextVer = currentVer + 1;
            const enriched: Record<string, unknown> = {
              ...incoming,
              syncVersion: nextVer,
              lastSyncedAt: new Date().toISOString(),
            };
            writeDb(enriched);
            broadcast(enriched);
            res.statusCode = 200;
            res.end(
              JSON.stringify({
                ok: true,
                syncVersion: nextVer,
                lastSyncedAt: enriched.lastSyncedAt,
                clients: clients.length,
              })
            );
          } catch (err) {
            res.statusCode = 500;
            res.end(JSON.stringify({ ok: false, error: String(err) }));
          }
        });
        return;
      }

      res.statusCode = 405;
      res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
    });
  };

  return {
    name: 'yatra-saathi-live-sync',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), yatraLiveSyncPlugin()],
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 5173,
    host: true,
  },
});
