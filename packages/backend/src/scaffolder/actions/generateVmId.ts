import { createTemplateAction } from '@backstage/plugin-scaffolder-node';

function randomPrefix(): 'nyz' | 'ldz' | 'sgz' {
  const prefixes = ['nyz', 'ldz', 'sgz'] as const;
  return prefixes[Math.floor(Math.random() * prefixes.length)];
}

function randomFourDigits(): string {
  return String(Math.floor(Math.random() * 10000)).padStart(4, '0');
}

export function createGenerateVmIdAction() {
  return createTemplateAction({
    id: 'compute:vm:generate-id',
    description: 'Generate a synthetic VM id (test mode)',
    async handler(ctx) {
      const vmId = `${randomPrefix()}${randomFourDigits()}d`;
      ctx.output('vmId', vmId);
      ctx.logger.info(`Generated vmId=${vmId}`);
    },
  });
}
