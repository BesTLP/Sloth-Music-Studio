import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const ALLOWED_PAGE_IDS = new Set([
  'chrome-header',
  'shelf',
  'reader-catalog',
  'reader-analysis',
  'work-article',
  'ppt',
  'terms',
  'stories',
  'about',
  'purchases',
]);

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

function studioFsPlugin(): Plugin {
  return {
    name: 'sloth-studio-fs-middleware',
    apply: 'serve',
    configureServer(server) {
      const layoutsDir = path.resolve(process.cwd(), 'public', 'layouts');

      server.middlewares.use('/__studio/capabilities', (_req, res) => {
        sendJson(res, 200, {
          localWrite: true,
          mode: 'vite-dev-fs',
          layoutsDir: 'public/layouts',
        });
      });

      server.middlewares.use('/__studio/save-layout', async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { error: 'Method Not Allowed' });
          return;
        }
        try {
          const raw = await readRequestBody(req);
          const parsed = JSON.parse(raw) as { pageId?: string; document?: unknown };
          const pageId = parsed.pageId;
          if (!pageId || !ALLOWED_PAGE_IDS.has(pageId)) {
            sendJson(res, 400, { error: `Invalid pageId: ${String(pageId)}` });
            return;
          }
          if (!parsed.document || typeof parsed.document !== 'object') {
            sendJson(res, 400, { error: 'Missing layout document' });
            return;
          }
          fs.mkdirSync(layoutsDir, { recursive: true });
          const targetPath = path.join(layoutsDir, `${pageId}.layout.json`);
          fs.writeFileSync(targetPath, `${JSON.stringify(parsed.document, null, 2)}\n`, 'utf8');
          sendJson(res, 200, {
            ok: true,
            path: `public/layouts/${pageId}.layout.json`,
            savedAt: new Date().toISOString(),
          });
        } catch (err) {
          sendJson(res, 500, {
            error: err instanceof Error ? err.message : 'Failed to save layout',
          });
        }
      });

      server.middlewares.use('/__studio/save-tokens', async (req, res) => {
        if (req.method !== 'POST') {
          sendJson(res, 405, { error: 'Method Not Allowed' });
          return;
        }
        try {
          const raw = await readRequestBody(req);
          const parsed = JSON.parse(raw) as { tokens?: unknown };
          if (!parsed.tokens || typeof parsed.tokens !== 'object') {
            sendJson(res, 400, { error: 'Missing tokens payload' });
            return;
          }
          fs.mkdirSync(layoutsDir, { recursive: true });
          const targetPath = path.join(layoutsDir, 'tokens.json');
          fs.writeFileSync(targetPath, `${JSON.stringify(parsed.tokens, null, 2)}\n`, 'utf8');
          sendJson(res, 200, {
            ok: true,
            path: 'public/layouts/tokens.json',
            savedAt: new Date().toISOString(),
          });
        } catch (err) {
          sendJson(res, 500, {
            error: err instanceof Error ? err.message : 'Failed to save tokens',
          });
        }
      });
    },
  };
}

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/Sloth-Music-Studio/' : '/',
  plugins: [react(), studioFsPlugin()],
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
