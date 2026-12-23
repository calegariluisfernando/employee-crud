import { NextFunction, Request, Response } from 'express';
import logger from '@app/Support/Logger';

export default class RequestLogger {
  public handle(req: Request, res: Response, next: NextFunction): void {
    res.on('finish', () => {
      logger.info({ method: req.method, path: req.path, status: res.statusCode }, 'http');
    });
    next();
  }
}
