import { HttpStatus } from '@app/Support/HttpStatus';

export default class HttpException extends Error {
  public constructor(
    public readonly status: HttpStatus,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
