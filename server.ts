import 'dotenv/config';
import express from 'express';
import {createServer as createHttpServer} from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {handleAnalyzeMeal, handleCalculatePlan} from './lib/geminiService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({limit: '12mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({status: 'ok'});
  });

  app.post('/api/analyze-meal', async (req, res) => {
    const result = await handleAnalyzeMeal(req.body);
    res.status(result.status).json(result.body);
  });

  app.post('/api/calculate-plan', async (req, res) => {
    const result = await handleCalculatePlan(req.body);
    res.status(result.status).json(result.body);
  });

  app.all('/api/*', (_req, res) => {
    res.status(404).json({error: 'API endpoint not found.'});
  });

  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (req.path.startsWith('/api/')) {
        const message = err instanceof Error ? err.message : 'Unexpected server error';
        res.status(400).json({error: message});
        return;
      }
      next(err);
    },
  );

  const httpServer = createHttpServer(app);

  if (isProduction) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: !disableHmr,
        ws: {server: httpServer},
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Nourish server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
