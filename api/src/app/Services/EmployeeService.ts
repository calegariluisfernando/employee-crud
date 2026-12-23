import { isObjectIdOrHexString } from 'mongoose';
import BadRequestException from '@app/Exceptions/BadRequestException';
import NotFoundException from '@app/Exceptions/NotFoundException';
import type { EmployeeListQuery } from '@app/Http/Requests/EmployeeListRequest';
import type { EmployeeData } from '@app/Http/Requests/EmployeeRequest';
import Employee, { nameCollation } from '@app/Models/Employee';
import databaseConfig from '@config/database';

const invalidDates = 'A data de demissão não pode ser anterior à data de admissão.';

export default class EmployeeService {
  private readonly pageSize = 20;

  public async list(query: EmployeeListQuery) {
    const { name, status, closingPeriod, admissionFrom, admissionTo, sort, order, page } = query;
    const direction = order === 'asc' ? 1 : -1;
    const options = this.operationOptions();
    const filter = {
      ...(name && { name: new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }),
      ...(status && { dismissalDate: status === 'active' ? null : { $ne: null } }),
      ...(closingPeriod && { closingPeriod }),
      ...((admissionFrom || admissionTo) && {
        admissionDate: {
          ...(admissionFrom && { $gte: admissionFrom }),
          ...(admissionTo && { $lte: admissionTo }),
        },
      }),
    };
    const list = Employee.find(filter)
      .sort({ [sort]: direction, _id: direction })
      .skip((page - 1) * this.pageSize)
      .limit(this.pageSize)
      .setOptions(options);

    if (sort === 'name') list.collation(nameCollation);

    const employees = await list.lean();
    let total = employees.length;
    if (employees.length === this.pageSize || page > 1) {
      const count = Employee.countDocuments(filter).setOptions(options);
      if (!Object.keys(filter).length) count.hint({ _id: 1 });
      total = await count;
    }
    return { employees, total, pages: Math.ceil(total / this.pageSize) };
  }

  public async findById(id: string) {
    this.validateId(id);
    const employee = await Employee.findById(id).setOptions(this.operationOptions()).lean();
    if (!employee) throw new NotFoundException('Funcionário não encontrado.');
    return employee;
  }

  public async create(data: EmployeeData) {
    this.validateBusinessRules(data);
    // create() não encaminha o prazo de escrita ao driver.
    const options = { ordered: true, ...this.operationOptions() };
    const [employee] = await Employee.insertMany([this.prepareForSave(data)], options);
    if (!employee) throw new Error('Falha ao cadastrar funcionário.');
    return employee;
  }

  public async update(id: string, data: EmployeeData) {
    this.validateId(id);
    this.validateBusinessRules(data);
    const changes = this.prepareForSave(data);
    const filter =
      data.dismissalDate === undefined
        ? {
            _id: id,
            $or: [{ dismissalDate: null }, { dismissalDate: { $gte: changes.admissionDate } }],
          }
        : { _id: id };

    const options = this.operationOptions();
    const employee = await Employee.findOneAndUpdate(filter, changes, {
      ...options,
      returnDocument: 'after',
      runValidators: true,
    });

    if (!employee) {
      if (
        data.dismissalDate === undefined &&
        (await Employee.exists({ _id: id }).setOptions(options))
      ) {
        throw new BadRequestException(invalidDates);
      }

      throw new NotFoundException('Funcionário não encontrado.');
    }

    return employee;
  }

  public async delete(id: string): Promise<void> {
    this.validateId(id);
    const result = await Employee.deleteOne({ _id: id }).setOptions(this.operationOptions());
    if (!result.deletedCount) throw new NotFoundException('Funcionário não encontrado.');
  }

  private validateId(id: string): void {
    if (!isObjectIdOrHexString(id)) {
      throw new BadRequestException('Identificador de funcionário inválido.');
    }
  }

  private operationOptions() {
    const maxTimeMS = databaseConfig.operationTimeoutMs;
    return { maxTimeMS, signal: AbortSignal.timeout(maxTimeMS) };
  }

  private validateBusinessRules(data: EmployeeData): void {
    const { admissionDate, dismissalDate, startTime, endTime } = data;

    if (dismissalDate && dismissalDate < admissionDate) {
      throw new BadRequestException(invalidDates);
    }

    if (endTime < startTime) {
      throw new BadRequestException(
        'O expediente deve terminar no mesmo dia, em horário igual ou posterior ao início.',
      );
    }
  }

  private prepareForSave({ admissionDate, dismissalDate, ...fields }: EmployeeData) {
    const changes = { ...fields, admissionDate: new Date(admissionDate) };

    if (dismissalDate === undefined) return changes;

    return { ...changes, dismissalDate: dismissalDate === null ? null : new Date(dismissalDate) };
  }
}
