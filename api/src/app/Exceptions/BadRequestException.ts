import HttpException from '@app/Exceptions/HttpException';
import { HttpStatus } from '@app/Support/HttpStatus';

export default class BadRequestException extends HttpException {
  public constructor(message = 'Requisição inválida.') {
    super(HttpStatus.BAD_REQUEST, 'BAD_REQUEST', message);
  }
}
