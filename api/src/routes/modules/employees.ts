import { Router } from 'express';
import EmployeeController from '@app/Http/Controllers/EmployeeController';
import EmployeeListRequest from '@app/Http/Requests/EmployeeListRequest';
import EmployeeRequest from '@app/Http/Requests/EmployeeRequest';

export default class EmployeeRouter {
  public register(router: Router): void {
    const controller = new EmployeeController();
    const listRequest = new EmployeeListRequest();
    const request = new EmployeeRequest();

    router.get('/employees', listRequest.validate, controller.index.bind(controller));
    router.get('/employees/:id', (req, res) => controller.show(req, res));
    router.post('/employees', request.validate, (req, res) => controller.store(req, res));
    router.put<{ id: string }>('/employees/:id', request.validate, (req, res) =>
      controller.update(req, res),
    );
    router.delete('/employees/:id', (req, res) => controller.destroy(req, res));
  }
}
