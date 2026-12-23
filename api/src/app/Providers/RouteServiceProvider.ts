import { Express } from 'express';
import V1Router from '@routes/v1';

export default class RouteServiceProvider {
  public boot(app: Express): void {
    new V1Router().register(app);
  }
}
