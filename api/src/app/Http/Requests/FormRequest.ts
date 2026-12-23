import type { Request, RequestHandler } from 'express';
import type { ZodType } from 'zod';
import HttpException from '@app/Exceptions/HttpException';
import { HttpStatus } from '@app/Support/HttpStatus';

export default abstract class FormRequest {
  protected readonly source: 'body' | 'query' = 'body';

  private isObject(input: unknown): input is Record<string, unknown> {
    return input !== null && typeof input === 'object' && !Array.isArray(input);
  }

  public abstract authorize(req: Request): boolean | Promise<boolean>;

  protected prepareForValidation(body: Record<string, unknown>): Record<string, unknown> {
    return body;
  }

  protected abstract rules(): ZodType;

  public readonly validate: RequestHandler = async (req, res, next) => {
    const input: unknown = req[this.source];
    const prepared = this.isObject(input) ? this.prepareForValidation(input) : input;

    if (!(await this.authorize(req))) {
      throw new HttpException(HttpStatus.FORBIDDEN, 'FORBIDDEN', 'Acesso não autorizado.');
    }

    const validated = await this.rules().parseAsync(prepared);
    if (this.source === 'query') res.locals.query = validated;
    else req.body = validated;
    next();
  };
}
