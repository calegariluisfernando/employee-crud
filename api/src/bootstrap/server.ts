import { Express } from 'express';
import appConfig from '@config/app';
import logger from '@app/Support/Logger';

export default class Server {
  public constructor(private readonly app: Express) {}

  public start() {
    return this.app.listen(appConfig.port, () => {
      logger.info({ port: appConfig.port }, `${appConfig.name} ouvindo`);
    });
  }
}
