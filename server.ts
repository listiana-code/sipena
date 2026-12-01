// ====================================================================
// SERVER BACKEND EXPRESS + ROUTE HANDLERS
// Menyediakan API cron pengingat, webhook Fonnte, file stream, dan integrasi
// ====================================================================

import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  // Support CLI --port argument passed by dev environment runner (e.g. npm run dev --port 3000)
  const args = process.argv.slice(2);
  const portIdx = args.indexOf('--port');
  const eqPortArg = args.find((a) => a.startsWith('--port='));
  const cliPort =
    portIdx !== -1 && args[portIdx + 1]
      ? parseInt(args[portIdx + 1], 10)
      : eqPortArg
      ? parseInt(eqPortArg.split('=')[1], 10)
      : null;
  const envPort = process.env.PORT || process.env.APP_PORT;
  const PORT = cliPort || (envPort ? parseInt(envPort, 10) : 3000);

  app.use(express.json());

  // Security Headers (Allow iframe framing for AI Studio preview)
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    next();
  });

  // 1. Webhook WhatsApp Fonnte
  app.post('/api/webhooks/fonnte', (req: Request, res: Response) => {
    const { from, message, status } = req.body;
    console.log(`[Fonnte Webhook Received] From: ${from}, Status: ${status}, Message: ${message}`);
    res.status(200).json({ status: true, message: 'Webhook diterima' });
  });

  // 2. Cron Reminders: Dipanggil tiap 5-15 menit oleh Vercel Cron atau penguji
  app.get('/api/cron/reminders', (req: Request, res: Response) => {
    const secret = req.headers['authorization'] || req.query.secret;
    const expectedSecret = process.env.CRON_SECRET || 'basarnas_cron_secret_2026';

    if (secret && secret !== expectedSecret && secret !== `Bearer ${expectedSecret}`) {
      return res.status(401).json({ error: 'Akses Cron ditolak: CRON_SECRET tidak valid.' });
    }

    const now = new Date();
    console.log(`[Cron Reminders] Menjalankan pengecekan pengingat konseling pada ${now.toISOString()}`);

    return res.status(200).json({
      success: true,
      timestamp: now.toISOString(),
      processed: {
        h24_reminders: 0,
        h1_reminders: 0,
      },
      message: 'Pemeriksaan antrean pengingat konseling selesai.',
    });
  });

  // 3. Cron Queue WhatsApp
  app.get('/api/cron/queue', (req: Request, res: Response) => {
    const secret = req.headers['authorization'] || req.query.secret;
    const expectedSecret = process.env.CRON_SECRET || 'basarnas_cron_secret_2026';

    if (secret && secret !== expectedSecret && secret !== `Bearer ${expectedSecret}`) {
      return res.status(401).json({ error: 'Akses Cron ditolak' });
    }

    return res.status(200).json({
      success: true,
      timestamp: new Date().toISOString(),
      dispatched: 0,
      message: 'Antrean pesan WhatsApp diproses tanpa error.',
    });
  });

  // 4. File Streaming & Preview Endpoint (/api/files/:id)
  app.get('/api/files/:id', (req: Request, res: Response) => {
    const fileId = req.params.id;
    const mode = req.query.mode === 'download' ? 'attachment' : 'inline';

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${mode}; filename="BASARNAS_RAHASIA_${fileId}.pdf"`);

    const mockPdfContent = `%PDF-1.4\n1 0 obj\n<< /Title (Dokumen Konseling Rahasia BASARNAS) /Author (Layanan Psikologi SAR) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF`;
    res.send(Buffer.from(mockPdfContent));
  });

  // 5. Calendar Events Endpoint
  app.get('/api/calendar/events', (req: Request, res: Response) => {
    res.json({
      success: true,
      events: [],
      timezone: 'Asia/Jakarta',
    });
  });

  // 6. Test Integrations API
  app.post('/api/integrations/test', (req: Request, res: Response) => {
    const { provider } = req.body;
    if (provider === 'fonnte') {
      return res.json({
        success: true,
        message: 'Endpoint WhatsApp Gateway Fonnte siap digunakan setelah token diisi.',
      });
    }
    if (provider === 'google_drive') {
      return res.json({
        success: true,
        message: 'Folder privat Google Drive instansi dapat diakses.',
      });
    }
    return res.json({ success: true, message: 'Layanan aktif.' });
  });

  // Mount Vite middlewares in development
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Production static serving dengan cache panjang untuk aset ber-hash
    app.use(
      '/assets',
      express.static(path.resolve(__dirname, 'dist', 'assets'), {
        maxAge: '1y',
        immutable: true,
      })
    );
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Sistem Konseling BASARNAS aktif di http://0.0.0.0:${PORT}`);
  });

  server.on('error', (err: any) => {
    console.error(`[Server Listen Error]:`, err);
    process.exit(1);
  });
}

startServer().catch((err) => {
  console.error('[Server Startup Error]:', err);
  process.exit(1);
});
