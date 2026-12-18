import { api, apiDelete, apiPatch, apiPost, apiPut } from './client';
import type { ApiNews, NewsInput } from '@/types/api';

/** Veřejné novinky (jen publikované, od nejnovějších). */
export const getNews = () => api<ApiNews[]>('/news');
/** Detail zveřejněné aktuality (koncept a stažená vrací 404). */
export const getNewsById = (id: string) => api<ApiNews>(`/news/${id}`);
export const getNewsAdmin = () => api<ApiNews[]>('/news/admin');
export const createNews = (input: NewsInput) => apiPost<ApiNews>('/news', input);
export const updateNews = (id: string, input: Partial<NewsInput>) =>
  apiPut<ApiNews>(`/news/${id}`, input);
export const deleteNews = (id: string) => apiDelete<{ message: string }>(`/news/${id}`);
/** US6 Zrušit zveřejnění – aktualita zmizí z veřejného výpisu, v administraci zůstane (stav withdrawn). */
export const withdrawNews = (id: string) => apiPatch<ApiNews>(`/news/${id}/withdraw`, {});
