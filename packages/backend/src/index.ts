import { createBackend } from '@backstage/backend-defaults';
import { createBackendModule, coreServices } from '@backstage/backend-plugin-api';
import { createAutomationRouter } from './plugins/automation';
import { scaffolderCustomActionsModule } from './modules/scaffolder/customActionsModule';
const backend = createBackend();

backend.add(import('@backstage/plugin-app-backend'));
backend.add(import('@backstage/plugin-proxy-backend'));
backend.add(import('@backstage/plugin-scaffolder-backend'));
backend.add(import('@backstage/plugin-scaffolder-backend-module-github'));
backend.add(import('@backstage/plugin-scaffolder-backend-module-notifications'));
backend.add(import('@backstage/plugin-techdocs-backend'));
backend.add(import('@backstage/plugin-auth-backend'));
backend.add(import('@backstage/plugin-auth-backend-module-guest-provider'));
backend.add(import('@backstage/plugin-catalog-backend'));
backend.add(import('@backstage/plugin-catalog-backend-module-scaffolder-entity-model'));
backend.add(import('@backstage/plugin-catalog-backend-module-logs'));
backend.add(import('@backstage/plugin-permission-backend'));
backend.add(import('@backstage/plugin-permission-backend-module-allow-all-policy'));
backend.add(import('@backstage/plugin-search-backend'));
backend.add(import('@backstage/plugin-search-backend-module-catalog'));
backend.add(import('@backstage/plugin-search-backend-module-techdocs'));
backend.add(import('@backstage/plugin-kubernetes-backend'));
backend.add(import('@backstage/plugin-notifications-backend'));
backend.add(import('@backstage/plugin-signals-backend'));

backend.add(scaffolderCustomActionsModule);
backend.add(
  createBackendModule({
    pluginId: 'app',
    moduleId: 'automation-http',
    register(env) {
      env.registerInit({
        deps: {
          http: coreServices.rootHttpRouter,
          logger: coreServices.logger,
          config: coreServices.rootConfig,
        },
        async init({ http, logger, config }) {
          const router = await createAutomationRouter({ logger, config });
          http.use('/api/automation', router);
          logger.info('Mounted automation router at /api/automation');
        },
      });
    },
  }),
);

backend.start();
