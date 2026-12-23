import { Express } from 'express';
import RouteServiceProvider from '@app/Providers/RouteServiceProvider';

// Ordem importa: providers são carregados de cima para baixo.
const providers = [new RouteServiceProvider()];

export default class ProviderLoader {
  public boot(app: Express): void {
    for (const provider of providers) {
      provider.boot(app);
    }
  }
}
