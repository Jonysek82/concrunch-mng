import { api } from './client';
import type { AuditEntry } from '@/types/api';

/** Backend povoluje limit 1–200, výchozí 100. Řazeno od nejnovějšího; filtry API zatím neumí. */
export const AUDIT_MAX_LIMIT = 200;

export const getAuditLog = (limit = 100) => api<AuditEntry[]>(`/audit?limit=${limit}`);
