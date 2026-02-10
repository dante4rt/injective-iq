import { serve } from '@hono/node-server';
import { OpenAPIHono } from '@hono/zod-openapi';
import { swaggerUI } from '@hono/swagger-ui';
import { cors } from 'hono/cors';
import { logger as honoLogger } from 'hono/logger';
import { errorHandler } from './utils/errors.js';
import { logger } from './utils/logger.js';
import { marketsApp } from './routes/markets.js';
import { intelligenceApp } from './routes/intelligence.js';
import { alertsApp } from './routes/alerts.js';

const app = new OpenAPIHono();

app.use('*', cors());
app.use('*', honoLogger());

app.onError(errorHandler);

app.get('/', (c) =>
  c.json({ name: 'InjectiveIQ', version: '1.0.0', docs: '/reference' }),
);

app.get('/health', (c) =>
  c.json({ status: 'ok', timestamp: new Date().toISOString() }),
);

app.route('/', marketsApp);
app.route('/', intelligenceApp);
app.route('/', alertsApp);

app.doc('/doc', {
  openapi: '3.1.0',
  info: {
    title: 'InjectiveIQ API',
    version: '1.0.0',
    description: 'AI-powered market intelligence for Injective Protocol',
  },
});

app.get('/reference', swaggerUI({ url: '/doc' }));

// Local development server (skipped on Vercel)
if (!process.env.VERCEL) {
  const port = Number(process.env.PORT) || 3000;
  serve({ fetch: app.fetch, port }, () => {
    logger.info('server_started', { port });
  });
}

export default app;
