import type { Request, Response } from 'express';
import { Router } from 'express';

import type { PullRequestEvent } from '../bitbucket/types';
import type { ConfigStore } from '../config/store';
import type { ReviewService } from '../services/reviewService';
import { logger } from '../utils/logger';

export const createWebhookRouter = (
  configStore: ConfigStore,
  reviewService: ReviewService,
): Router => {
  const router = Router();

  router.post('/bitbucket', async (request: Request, response: Response) => {
    const configuration = configStore.getConfig();
    const expectedSecret = configuration.server.webhookSecret;
    if (expectedSecret) {
      const providedSecret = request.header('x-webhook-secret');
      if (providedSecret !== expectedSecret) {
        logger.warn('Rejected webhook due to invalid secret');
        return response.status(401).json({ message: 'Invalid webhook secret' });
      }
    }

    const event = request.body as PullRequestEvent;
    const eventKey = request.header('x-event-key') ?? event.eventKey ?? 'unknown';
    logger.info('Received webhook event %s', eventKey);
    await reviewService.handleEvent({ ...event, eventKey });
    return response.status(202).json({ status: 'accepted' });
  });

  return router;
};
