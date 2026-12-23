import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import RequestLogger from '@app/Http/Middleware/RequestLogger';
import appConfig from '@config/app';
import loggingConfig from '@config/logging';

export default class Kernel {
  public register(app: Express): void {
    app.set('trust proxy', appConfig.trustProxyList);

    app.use(helmet());

    app.use(
      cors({
        origin: appConfig.cors.origins,
        exposedHeaders: ['X-Total-Count', 'X-Total-Pages'],
      }),
    );

    if (loggingConfig.http.enabled) {
      const requestLogger = new RequestLogger();
      app.use((req, res, next) => requestLogger.handle(req, res, next));
    }

    app.use(express.json({ limit: appConfig.jsonBodyLimit }));
  }
}
