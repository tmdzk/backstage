import fs from 'fs-extra';
import path from 'path';
import yaml from 'yaml';
import { createTemplateAction } from '@backstage/plugin-scaffolder-node';
import { Config } from '@backstage/config';

type Input = {
  entity: any; // Backstage entity object
};

export function createCatalogUpsertAction(options: { config: Config }) {
  const { config } = options;

  const dynamicCatalogDir =
    config.getOptionalString('catalog.dynamicDir') ?? '/app/pas_catalog/dynamic';

  return createTemplateAction<Input, { entityPath: string }>({
    id: 'catalog:upsert',
    description: 'Write an entity YAML into a catalog-indexed directory (local file provider).',
    async handler(ctx) {
      const entity = ctx.input.entity;

      if (!entity?.kind || !entity?.metadata?.name) {
        throw new Error('catalog:upsert requires input.entity.kind and input.entity.metadata.name');
      }

      // Make sure spec.lifecycle exists (Backstage requires it for Component)
      if (entity.kind === 'Component') {
        entity.spec ??= {};
        entity.spec.lifecycle ??= 'production';
      }

      await fs.ensureDir(dynamicCatalogDir);

      const fileName = `${entity.kind.toLowerCase()}-${entity.metadata.name}.yaml`;
      const entityPath = path.join(dynamicCatalogDir, fileName);

      const serialized = yaml.stringify(entity);
      await fs.writeFile(entityPath, serialized, 'utf8');

      ctx.logger.info(`Wrote entity to ${entityPath}`);
      ctx.output('entityPath', entityPath);
    },
  });
}
