import { Request, Response } from 'express';
import HealthService from '@app/Services/HealthService';
import { HttpStatus } from '@app/Support/HttpStatus';

export default class HealthController {
  public constructor(private readonly healthService: HealthService = new HealthService()) {}

  public live(req: Request, res: Response): void {
    res.json({ status: 'ok' });
  }

  public async show(req: Request, res: Response): Promise<void> {
    const report = await this.healthService.check();
    res
      .status(report.status === 'ok' ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE)
      .json(report);
  }
}
