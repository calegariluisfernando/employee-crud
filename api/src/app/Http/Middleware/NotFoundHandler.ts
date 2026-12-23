import { Request, Response } from 'express';
import { HttpStatus } from '@app/Support/HttpStatus';

export default class NotFoundHandler {
  public handle(req: Request, res: Response): void {
    res.status(HttpStatus.NOT_FOUND).json({
      error: { code: 'NOT_FOUND', message: `Rota não encontrada: ${req.method} ${req.path}` },
    });
  }
}
