import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getNews } from '@/api/news';
import { Card } from '@/components/ui/Card';
import { FormMessage } from '@/components/ui/FormField';
import { PageTitle } from '@/components/ui/PageTitle';
import { formatNewsDate } from './formatNewsDate';

export function NewsPage() {
  const news = useQuery({ queryKey: ['news'], queryFn: getNews });

  return (
    <>
      <PageTitle>Novinky</PageTitle>

      {news.isLoading && (
        <p role="status" className="mt-5 text-center text-muted">
          Načítání novinek...
        </p>
      )}
      {news.isError && (
        <FormMessage kind="error">Novinky se nepodařilo načíst. {news.error.message}</FormMessage>
      )}
      {news.isSuccess && news.data.length === 0 && (
        <Card className="py-8 text-center text-muted">Zatím nebyly zveřejněny žádné novinky.</Card>
      )}

      <ul className="flex flex-col gap-3">
        {(news.data ?? []).map((post) => (
          <li key={post._id}>
            <Link to={`/novinky/${post._id}`} className="block">
              <Card>
                <time className="text-xs text-muted" dateTime={post.publishedAt ?? post.createdAt}>
                  {formatNewsDate(post.publishedAt ?? post.createdAt)}
                </time>
                <h3 className="mt-1 font-bold">{post.title}</h3>
                <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-muted">{post.content}</p>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
