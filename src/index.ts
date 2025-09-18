import path from 'node:path';

import cors from 'cors';
import express from 'express';

import { BitbucketClient } from './bitbucket/client';
import { ConfigStore } from './config/store';
import { ProviderRegistry } from './llm/providerRegistry';
import { createConfigRouter } from './routes/config';
import { createHealthRouter } from './routes/health';
import { createWebhookRouter } from './routes/webhook';
import { ReviewService } from './services/reviewService';
import { renderConfigPage } from './ui/configPage';
import { logger } from './utils/logger';

const bootstrap = async (): Promise<void> => {
  const configPath = process.env.CONFIG_PATH ?? path.join(process.cwd(), 'data/config.json');
  const configStore = new ConfigStore(configPath);
  await configStore.initialize();

  const initialConfig = configStore.getConfig();
  const bitbucketClient = new BitbucketClient(initialConfig.bitbucket);
  const providerRegistry = new ProviderRegistry();
  const reviewService = new ReviewService(configStore, bitbucketClient, providerRegistry);

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  app.get('/', (_request, response) => {
    response.setHeader('Content-Type', 'text/html');
    response.send(renderConfigPage());
  });

  app.use('/health', createHealthRouter());
  app.use('/api/config', createConfigRouter(configStore));
  app.use('/webhook', createWebhookRouter(configStore, reviewService));

  const { server } = configStore.getConfig();
  const port = Number(process.env.PORT ?? server.port ?? 8080);
  const host = process.env.HOST ?? server.host ?? '0.0.0.0';

  app.listen(port, host, () => {
    logger.info('Server listening on http://%s:%s', host, port);
  });
};

void bootstrap().catch((error) => {
  logger.error('Failed to bootstrap application', error);
  process.exit(1);
});
