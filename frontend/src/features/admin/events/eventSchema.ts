import { z } from 'zod';

const isValidDateOnly = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

// Pole odpovídají modelu Event a validaci eventRules na backendu.
export const createEventSchema = (startDate?: string, endDate?: string) =>
  z
    .object({
      title: z
        .string()
        .trim()
        .min(3, 'Název musí mít alespoň 3 znaky')
        .max(120, 'Název může mít nejvýše 120 znaků'),
      description: z
        .string()
        .trim()
        .min(1, 'Popis je povinný')
        .max(2000, 'Popis může mít nejvýše 2000 znaků'),
      day: z
        .string()
        .min(1, 'Zadejte datum')
        .refine(isValidDateOnly, { message: 'Zadejte platné datum' }),
      startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Zadejte začátek'),
      endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Zadejte konec'),
      location: z.string().trim().min(1, 'Místo je povinné').max(120, 'Místo může mít nejvýše 120 znaků'),
      status: z.enum(['draft', 'published']),
      performerIds: z.array(z.string()),
      tagIds: z.array(z.string()),
    })
    .refine((d) => !startDate || !endDate || (d.day >= startDate && d.day <= endDate), {
      message: startDate && endDate
        ? `Datum musí být v rozsahu ${startDate} až ${endDate}`
        : 'Datum je mimo rozsah festivalu',
      path: ['day'],
    })
    .refine((d) => !d.startTime || !d.endTime || d.endTime > d.startTime, {
      message: 'Konec musí být po začátku',
      path: ['endTime'],
    });

export const eventSchema = createEventSchema();

export type EventFormValues = z.infer<typeof eventSchema>;
