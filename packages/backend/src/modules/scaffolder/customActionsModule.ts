import { createBackendModule, coreServices } from '@backstage/backend-plugin-api';
import { scaffolderActionsExtensionPoint } from '@backstage/plugin-scaffolder-node';

import { createGenerateVmIdAction } from '../../scaffolder/actions/generateVmId';
import { createCatalogUpsertAction } from '../../scaffolder/actions/catalogUpsert';

export const scaffolderCustomActionsModule = createBackendModule({
  pluginId: 'scaffolder',
  moduleId: 'custom-actions',
  register(env) {
    env.registerInit({
      deps: {
        actions: scaffolderActionsExtensionPoint,
        logger: coreServices.logger,
        config: coreServices.rootConfig,
      },
      async init({ actions, logger, config }) {
        const vmIdAction = createGenerateVmIdAction();
        const upsertAction = createCatalogUpsertAction({ config });

        logger.info(`Registering scaffolder actions: ${vmIdAction.id}, ${upsertAction.id}`);

        actions.addActions(vmIdAction, upsertAction);
      },
    });
  },
});
