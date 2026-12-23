import HttpException from '@app/Exceptions/HttpException';
import { HttpStatus } from '@app/Support/HttpStatus';

export default class NotFoundException extends HttpException {
  public constructor(message = 'Recurso não encontrado.') {
    super(HttpStatus.NOT_FOUND, 'NOT_FOUND', message);
  }
}
