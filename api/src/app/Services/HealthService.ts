import { pingDatabase } from '@database/client';

export default class HealthService {
  public async check() {
    const ready = await pingDatabase();
    return {
      status: ready ? 'ok' : 'unavailable',
      uptimeSeconds: Math.round(process.uptime()),
      database: ready ? 'ok' : 'unavailable',
    };
  }
}
