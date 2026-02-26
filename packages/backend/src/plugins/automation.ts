import express from 'express';
import Router from 'express-promise-router';
import type { Config } from '@backstage/config';
import type { LoggerService } from '@backstage/backend-plugin-api';

export interface AutomationRouterOptions {
  logger: LoggerService;
  config: Config;
}

export async function createAutomationRouter(
  options: AutomationRouterOptions,
): Promise<express.Router> {
  const { logger, config } = options;

  // express-promise-router returns a proper middleware/router function
  const router = Router();
  router.use(express.json());

  const baseUrl = config.getString('automation.baseUrl');
  const token = config.getOptionalString('automation.token');

  router.post('/trigger/:kind', async (req, res) => {
    const kind = req.params.kind;
    const url = `${baseUrl.replace(/\/+$/, '')}/${kind}`;

    logger.info(`Automation trigger: kind=${kind} -> ${url}`);

    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(req.body ?? {}),
    });

    const contentType = resp.headers.get('content-type') ?? 'text/plain';
    const text = await resp.text();

    res.status(resp.status).type(contentType).send(text);
  });

  // Important: return the router itself (callable middleware)
  return router;
}
