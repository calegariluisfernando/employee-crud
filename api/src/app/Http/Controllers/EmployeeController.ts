import type { Request, Response } from 'express';
import type { EmployeeListQuery } from '@app/Http/Requests/EmployeeListRequest';
import type { EmployeeData } from '@app/Http/Requests/EmployeeRequest';
import type Employee from '@app/Models/Employee';
import EmployeeService from '@app/Services/EmployeeService';
import { HttpStatus } from '@app/Support/HttpStatus';

type EmployeeRecord = Pick<InstanceType<typeof Employee>, keyof EmployeeData | '_id'>;

export default class EmployeeController {
  public constructor(private readonly service: EmployeeService = new EmployeeService()) {}

  public async index(
    _req: Request,
    res: Response<unknown, { query: EmployeeListQuery }>,
  ): Promise<void> {
    const { employees, total, pages } = await this.service.list(res.locals.query);
    res.set('Cache-Control', 'no-store');
    res.set('X-Total-Count', String(total));
    res.set('X-Total-Pages', String(pages));
    res.json(employees.map((employee) => this.serialize(employee)));
  }

  public async show(req: Request<{ id: string }>, res: Response): Promise<void> {
    const employee = await this.service.findById(req.params.id);
    res.json(this.serialize(employee));
  }

  public async store(req: Request<object, unknown, EmployeeData>, res: Response): Promise<void> {
    const employee = await this.service.create(req.body);
    res.status(HttpStatus.CREATED).json(this.serialize(employee));
  }

  public async update(
    req: Request<{ id: string }, unknown, EmployeeData>,
    res: Response,
  ): Promise<void> {
    const employee = await this.service.update(req.params.id, req.body);
    res.json(this.serialize(employee));
  }

  public async destroy(req: Request<{ id: string }>, res: Response): Promise<void> {
    await this.service.delete(req.params.id);
    res.status(HttpStatus.NO_CONTENT).end();
  }

  private serialize(employee: EmployeeRecord) {
    return {
      id: employee._id.toString(),
      name: employee.name,
      admissionDate: employee.admissionDate.toISOString().slice(0, 10),
      dismissalDate: employee.dismissalDate?.toISOString().slice(0, 10) ?? null,
      startTime: employee.startTime,
      endTime: employee.endTime,
      closingPeriod: employee.closingPeriod,
    };
  }
}
