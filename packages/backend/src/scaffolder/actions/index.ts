import { createGenerateVmIdAction } from './generateVmId';
import { createCatalogUpsertAction } from './catalogUpsert';

export const allScaffolderActions = (config: any) => [
  createGenerateVmIdAction(),
  createCatalogUpsertAction({ config })
];
