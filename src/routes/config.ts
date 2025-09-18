import type { Request, Response } from 'express';
import { Router } from 'express';

import type { Configuration } from '../config/schema';
import type { ConfigStore } from '../config/store';
import type { DeepPartial } from '../utils/types';

export const createConfigRouter = (configStore: ConfigStore): Router => {
  const router = Router();

  router.get('/', (_: Request, response: Response) => {
    const configuration = configStore.getConfig();
    response.json(configuration);
  });

  router.put('/', async (request: Request, response: Response) => {
    try {
      const payload = request.body as DeepPartial<Configuration>;
      const updated = await configStore.updateConfig(payload);
      response.json(updated);
    } catch (error) {
      response.status(400).json({
        message: (error as Error).message,
      });
    }
  });

  return router;
};
