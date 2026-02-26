import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import { Config } from '@backstage/config';
import { z } from 'zod';

const inputSchema = z.object({
  endpoint: z.string().min(1),
  payload: z.record(z.any()).optional(),
});

export function createAutomationTriggerAction(options: { config: Config }) {
  const baseUrl = options.config.getString('automation.baseUrl');
  const token = options.config.getOptionalString('automation.token');

  return createTemplateAction({
    id: 'mycompany:automation:trigger',
    description: 'Call a private automation API endpoint with a JSON payload',
    schema: {
      input: {
        type: 'object',
        required: ['endpoint'],
        properties: {
          endpoint: { type: 'string' },
          payload: { type: 'object' },
        },
      },
      output: {
        type: 'object',
        properties: {
          result: { type: 'object' },
        },
      },
    },
    async handler(ctx) {
      const { endpoint, payload } = inputSchema.parse(ctx.input);

      const url = new URL(endpoint, baseUrl).toString();

      ctx.logger.info(`POST ${url}`);

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(payload ?? {}),
      });

      const bodyText = await res.text();
      let parsed: unknown = bodyText;

      try {
        parsed = bodyText ? JSON.parse(bodyText) : {};
      } catch {
        // keep raw text if not JSON
      }

      if (!res.ok) {
        ctx.logger.error(`Automation API error ${res.status}: ${bodyText}`);
        throw new Error(`Automation API failed (${res.status})`);
      }

      ctx.output('result', parsed as any);
    },
  });
}
