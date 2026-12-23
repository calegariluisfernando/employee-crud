import moment from 'moment';
import { z } from 'zod';
import { CLOSING_PERIODS } from '@app/Models/Employee';
import FormRequest from './FormRequest';

const date = z.iso
  .date({ error: 'Data inválida.' })
  .transform((value) => moment.utc(value).toDate());
const invalidPage = 'A página deve ser um número inteiro positivo.';

const employeeListSchema = z
  .strictObject({
    page: z
      .string({ error: invalidPage })
      .regex(/^[1-9]\d*$/, invalidPage)
      .transform(Number)
      .pipe(z.int32({ error: invalidPage }))
      .default(1),
    name: z.string().trim().min(1).max(150).optional(),
    status: z.enum(['active', 'dismissed']).optional(),
    closingPeriod: z.enum(CLOSING_PERIODS).optional(),
    admissionFrom: date.optional(),
    admissionTo: date.optional(),
    sort: z.enum(['admissionDate', 'name']).default('admissionDate'),
    order: z.enum(['asc', 'desc']).default('asc'),
  })
  .refine(
    ({ admissionFrom, admissionTo }) =>
      !admissionFrom || !admissionTo || admissionFrom <= admissionTo,
    { path: ['admissionTo'], message: 'A data final não pode ser anterior à inicial.' },
  );

export type EmployeeListQuery = z.infer<typeof employeeListSchema>;

export default class EmployeeListRequest extends FormRequest {
  protected override readonly source = 'query';

  public authorize(): boolean {
    return true;
  }

  protected rules() {
    return employeeListSchema;
  }
}
