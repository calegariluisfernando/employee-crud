import { isDuplicateKey } from '@database/client';
import { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import HttpException from '@app/Exceptions/HttpException';
import { HttpStatus } from '@app/Support/HttpStatus';
import logger from '@app/Support/Logger';

export default class ErrorHandler {
  public handle(err: unknown, req: Request, res: Response, next: NextFunction): void {
    if (res.headersSent) {
      next(err);
      return;
    }

    if (err instanceof Error && 'type' in err) {
      if (err.type === 'entity.parse.failed') {
        res.status(HttpStatus.BAD_REQUEST).json({
          error: {
            code: 'INVALID_JSON',
            message: 'O corpo da requisição deve conter JSON válido.',
          },
        });
        return;
      }

      if (err.type === 'entity.too.large') {
        res.status(HttpStatus.PAYLOAD_TOO_LARGE).json({
          error: {
            code: 'PAYLOAD_TOO_LARGE',
            message: 'O corpo da requisição excede o limite permitido.',
          },
        });
        return;
      }
    }

    if (err instanceof z.ZodError) {
      const { fieldErrors, formErrors } = z.flattenError(err);
      res.status(HttpStatus.UNPROCESSABLE_ENTITY).json({
        message: 'Os dados informados são inválidos.',
        errors: formErrors.length ? { ...fieldErrors, _form: formErrors } : fieldErrors,
      });
      return;
    }

    if (err instanceof HttpException) {
      res.status(err.status).json({ error: { code: err.code, message: err.message } });
      return;
    }

    if (isDuplicateKey(err)) {
      res.status(HttpStatus.CONFLICT).json({
        error: { code: 'CONFLICT', message: 'Já existe um registro com esse valor único.' },
      });
      return;
    }

    logger.error({ err }, 'erro não tratado no pipeline HTTP');
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: { code: 'INTERNAL', message: 'Erro interno.' },
    });
  }
}
