import { Router } from 'express';
import HealthController from '@app/Http/Controllers/HealthController';

export default class HealthRouter {
  public register(router: Router): void {
    const controller = new HealthController();
    router.get('/health/live', (req, res) => controller.live(req, res));
    router.get(['/health', '/health/ready'], (req, res, next) => {
      controller.show(req, res).catch(next);
    });
  }
}
