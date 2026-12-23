import { z } from 'zod';
import { CLOSING_PERIODS } from '@app/Models/Employee';
import FormRequest from './FormRequest';

const employeeSchema = z.object(
  {
    name: z
      .string({ error: 'Informe o nome do funcionário.' })
      .trim()
      .min(1, 'O nome é obrigatório.')
      .regex(/^[^\p{N}]*$/u, 'O nome não pode conter números.'),
    admissionDate: z.iso.date({
      error: 'Informe uma data de admissão válida no formato AAAA-MM-DD.',
    }),
    dismissalDate: z.iso
      .date({ error: 'Informe uma data de demissão válida no formato AAAA-MM-DD.' })
      .nullish(),
    startTime: z.iso.time({
      precision: -1,
      error: 'Informe o horário de início no formato HH:mm.',
    }),
    endTime: z.iso.time({
      precision: -1,
      error: 'Informe o horário de término no formato HH:mm.',
    }),
    closingPeriod: z.enum(CLOSING_PERIODS, {
      error: `Selecione uma periodicidade de fechamento válida (${CLOSING_PERIODS.join(', ')}).`,
    }),
  },
  { error: 'Informe os dados do funcionário.' },
);

export type EmployeeData = z.infer<typeof employeeSchema>;

export default class EmployeeRequest extends FormRequest {
  public authorize(): boolean {
    return true;
  }

  protected override prepareForValidation(body: Record<string, unknown>) {
    return body.dismissalDate === '' ? { ...body, dismissalDate: null } : body;
  }

  protected rules() {
    return employeeSchema;
  }
}
