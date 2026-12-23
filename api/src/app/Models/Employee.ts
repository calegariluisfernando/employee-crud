import { model, Schema } from 'mongoose';

export const CLOSING_PERIODS = ['Mensal', 'Bimestral', 'Trimestral', 'Semestral', 'Anual'] as const;

export type ClosingPeriod = (typeof CLOSING_PERIODS)[number];

const employeeSchema = new Schema(
  {
    name: { type: String, required: true },
    admissionDate: { type: Date, required: true },
    dismissalDate: { type: Date, default: null },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    closingPeriod: { type: String, required: true, enum: CLOSING_PERIODS },
  },
  { autoCreate: false, autoIndex: false },
);

export const nameCollation = { locale: 'pt', strength: 2 } as const;

employeeSchema.index({ admissionDate: 1, _id: 1 });
employeeSchema.index({ closingPeriod: 1, admissionDate: 1, _id: 1 });
employeeSchema.index({ name: 1, _id: 1 }, { collation: nameCollation });

export default model('Employee', employeeSchema);
