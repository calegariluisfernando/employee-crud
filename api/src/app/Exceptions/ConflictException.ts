import HttpException from '@app/Exceptions/HttpException';
import { HttpStatus } from '@app/Support/HttpStatus';

export default class ConflictException extends HttpException {
  public constructor(message = 'Conflito com o estado atual do recurso.') {
    super(HttpStatus.CONFLICT, 'CONFLICT', message);
  }
}
