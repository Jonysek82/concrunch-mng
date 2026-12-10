import { api, apiDelete, apiPost, apiPut } from './client';
import type { ApiMerchant, ApiPerformer, ApiTag, MerchantInput, PerformerInput } from '@/types/api';

/** Tagy řazené podle české abecedy (API řadí podle kódu znaků, takže např. „Čaj“ končí na konci). */
export const getTags = async () =>
  (await api<ApiTag[]>('/tags')).sort((a, b) => a.name.localeCompare(b.name, 'cs'));
export const createTag = (input: { name: string; type: string; color: string }) =>
  apiPost<ApiTag>('/tags', input);
export const updateTag = (id: string, input: { name: string; type: string; color: string }) =>
  apiPut<ApiTag>(`/tags/${id}`, input);
export const deleteTag = (id: string) => apiDelete<{ message: string }>(`/tags/${id}`);

// Veřejné seznamy (jen zveřejněné záznamy, tagy populované)
export const getPerformers = () => api<ApiPerformer[]>('/performers');
export const getMerchants = () => api<ApiMerchant[]>('/merchants');

export const getPerformersAdmin = () => api<ApiPerformer[]>('/performers/admin');
export const createPerformer = (input: PerformerInput) => apiPost<ApiPerformer>('/performers', input);
export const updatePerformer = (id: string, input: Partial<PerformerInput>) =>
  apiPut<ApiPerformer>(`/performers/${id}`, input);
export const deletePerformer = (id: string) => apiDelete<{ message: string }>(`/performers/${id}`);

export const getMerchantsAdmin = () => api<ApiMerchant[]>('/merchants/admin');
export const createMerchant = (input: MerchantInput) => apiPost<ApiMerchant>('/merchants', input);
export const updateMerchant = (id: string, input: Partial<MerchantInput>) =>
  apiPut<ApiMerchant>(`/merchants/${id}`, input);
export const deleteMerchant = (id: string) => apiDelete<{ message: string }>(`/merchants/${id}`);