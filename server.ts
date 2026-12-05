import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDatabase, getDatabaseName } from './server/config/database.ts';
import reportRoutes from './server/routes/reportRoutes.ts';
import userRoutes from './server/routes/userRoutes.ts';
import { apiNotFoundHandler, apiErrorHandler } from './server/middleware/errorHandler.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function createApiApp(customUri?: string) {
  await connectDatabase(customUri);

  const app = express();

  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Controlled CORS for local dev / configured APP_URL (REST clients like Postman/Thunder Client omit Origin)
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const allowedOrigins = new Set<string>([
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ]);
    if (process.env.APP_URL) {
      allowedOrigins.add(process.env.APP_URL.replace(/\/$/, ''));
    }

    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }

    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }

    next();
  });

  // Concise API request logging for server visibility
  app.use('/api', (req, _res, next) => {
    console.log(`[API] ${new Date().toISOString()} ${req.method} ${req.originalUrl}`);
    next();
  });

  // Health & DB info endpoint
  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'iUlat Montalban / E-Sumbong Mo REST API',
      database: `${getDatabaseName()} (MongoDB)`,
      timestamp: new Date().toISOString(),
    });
  });

  // Hazard Reports REST API
  app.use('/api/reports', reportRoutes);

  // User & Admin Accounts REST API
  app.use('/api/users', userRoutes);

  // API 404 handler (only for unmatched /api/* routes)
  app.use('/api', apiNotFoundHandler);

  // Centralized API error handler
  app.use('/api', apiErrorHandler);

  return app;
}

async function startServer() {
  const app = await createApiApp();
  const PORT = Number(process.env.PORT) || 3000;
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`iUlat Montalban (E-Sumbong Mo) Express server running on http://localhost:${PORT}`);
    console.log(`MongoDB connected to database: ${getDatabaseName()}`);
  });
}

// Start HTTP server only when executed directly (allows importing createApiApp in tests)
const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isDirectExecution) {
  startServer().catch((err) => {
    console.error('Failed to start Express server:', err);
    process.exit(1);
  });
}