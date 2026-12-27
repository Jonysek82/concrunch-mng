import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { ApiError } from '@/api/client';
import { getNewsById } from '@/api/news';
import { Card } from '@/components/ui/Card';
import { FormMessage } from '@/components/ui/FormField';
import { formatNewsDate } from './formatNewsDate';

const isNotFound = (err: unknown) => err instanceof ApiError && (err.status === 404 || err.status === 400);

export function NewsDetailPage() {
  const { id = '' } = useParams();
  const post = useQuery({
    queryKey: ['news', id],
    queryFn: () => getNewsById(id),
    retry: (count, err) => !isNotFound(err) && count < 1,
  });

  return (
    <>
      <Link
        to="/novinky"
        className="mb-4 mt-2 inline-flex items-center gap-1.5 text-sm text-muted hover:text-text"
      >
        <ArrowLeft size={16} aria-hidden />
        Zpět na novinky
      </Link>

      {post.isLoading && (
        <p role="status" className="mt-5 text-center text-muted">
          Načítání...
        </p>
      )}

      {post.isError &&
        (isNotFound(post.error) ? (
          <Card className="py-8 text-center text-muted">Tato novinka nebyla nalezena.</Card>
        ) : (
          <FormMessage kind="error">Novinku se nepodařilo načíst. {post.error.message}</FormMessage>
        ))}

      {post.isSuccess && (
        <article>
          <time className="text-xs text-muted" dateTime={post.data.publishedAt ?? post.data.createdAt}>
            {formatNewsDate(post.data.publishedAt ?? post.data.createdAt)}
          </time>
          <h1 className="mt-1 text-2xl font-bold">{post.data.title}</h1>
          <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{post.data.content}</p>
          {post.data.eventId && (
            <Link
              to={`/program/${post.data.eventId}`}
              className="mt-4 inline-block text-sm font-medium text-accent hover:underline"
            >
              Zobrazit akci →
            </Link>
          )}
        </article>
      )}
    </>
  );
}
