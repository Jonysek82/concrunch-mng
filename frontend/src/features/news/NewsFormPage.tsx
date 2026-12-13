import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createNews, getNewsAdmin, updateNews } from '@/api/news';
import { Card } from '@/components/ui/Card';
import { buttonClass, Field, FormMessage, inputClass, RequiredNote } from '@/components/ui/FormField';
import { newsSchema, type NewsFormValues } from './newsSchema';

const defaultValues: NewsFormValues = { title: '', content: '', status: 'draft' };

export function NewsFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const newsQuery = useQuery({
    queryKey: ['news-admin'],
    queryFn: getNewsAdmin,
    enabled: isEdit,
  });
  const existing = newsQuery.data?.find((n) => n._id === id);
  const notFound = isEdit && newsQuery.isSuccess && !existing;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewsFormValues>({ resolver: zodResolver(newsSchema), defaultValues });

  useEffect(() => {
    if (existing) {
      // Stažená aktualita (withdrawn) se ve formuláři upravuje jako koncept – US6 FE dořeší Lenka.
      reset({ title: existing.title, content: existing.content, status: existing.status === 'published' ? 'published' : 'draft' });
    }
  }, [existing, reset]);

  const mutation = useMutation({
    mutationFn: (data: NewsFormValues) => (id ? updateNews(id, data) : createNews(data)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['news-admin'] });
      queryClient.invalidateQueries({ queryKey: ['news'] });
      navigate('/admin/novinky');
    },
  });

  const busy = mutation.isPending || (isEdit && newsQuery.isLoading) || notFound;

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">{isEdit ? 'Upravit novinku' : 'Nová novinka'}</h1>
        <Link to="/admin/novinky" className="text-sm text-muted hover:text-text">
          Zpět na novinky
        </Link>
      </div>
      <Card className="max-w-2xl">
        {newsQuery.error && (
          <div className="mb-4">
            <FormMessage kind="error">Novinku se nepodařilo načíst. {newsQuery.error.message}</FormMessage>
          </div>
        )}
        {notFound && (
          <div className="mb-4">
            <FormMessage kind="error">Novinka nebyla nalezena, možná už byla smazána.</FormMessage>
          </div>
        )}
        <form noValidate onSubmit={handleSubmit((v) => mutation.mutate(v))} className="flex flex-col gap-4">
          <RequiredNote />
          <Field label="Nadpis" required error={errors.title?.message}>
            <input className={inputClass} disabled={busy} aria-required="true" {...register('title')} />
          </Field>
          <Field label="Text novinky" required error={errors.content?.message}>
            <textarea
              rows={8}
              className={inputClass}
              disabled={busy}
              aria-required="true"
              {...register('content')}
            />
          </Field>
          <Field
            label="Stav"
            error={errors.status?.message}
            hint="Koncept vidí jen organizátoři; publikovaná novinka se zobrazí návštěvníkům."
          >
            <select className={inputClass} disabled={busy} {...register('status')}>
              <option value="draft">Koncept</option>
              <option value="published">Publikováno</option>
            </select>
          </Field>
          {mutation.error && <FormMessage kind="error">{mutation.error.message}</FormMessage>}
          <button type="submit" className={`${buttonClass} self-start`} disabled={busy}>
            {mutation.isPending ? 'Ukládám...' : isEdit ? 'Uložit změny' : 'Vytvořit novinku'}
          </button>
        </form>
      </Card>
    </>
  );
}
