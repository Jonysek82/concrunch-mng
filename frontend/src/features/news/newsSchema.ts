import { z } from 'zod';

// Pole odpovídají modelu News a validaci newsRules na backendu (titulek a obsah jsou povinné).
export const newsSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Nadpis je povinný')
    .max(150, 'Nadpis může mít nejvýše 150 znaků'),
  content: z
    .string()
    .trim()
    .min(1, 'Text novinky je povinný')
    .max(5000, 'Text může mít nejvýše 5000 znaků'),
  status: z.enum(['draft', 'published', 'withdrawn']),
  // Akce, ze které byla aktualita vygenerována / na kterou odkazuje; prázdný řetězec = žádná.
  eventId: z.string(),
});

export type NewsFormValues = z.infer<typeof newsSchema>;
