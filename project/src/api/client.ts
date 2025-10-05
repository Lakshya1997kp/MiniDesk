import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { v4 as uuidv4 } from 'uuid';

export type Role = 'user' | 'agent' | 'admin';

export interface ApiError {
  error: {
    code: string;
    field?: string;
    message?: string;
  };
}

export interface Ticket {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high';
  assigneeId?: string;
  creatorId: string;
  slaDueAt: string; // ISO
  version: number; // for optimistic locking
  createdAt: string;
  updatedAt: string;
  latestCommentSnippet?: string;
}

export interface Comment {
  id: string;
  ticketId: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  next_offset: number | null;
}

function createApiClient(baseURL: string): AxiosInstance {
  const instance = axios.create({ baseURL, withCredentials: true });

  instance.interceptors.request.use((config) => {
    // Idempotency for create POSTs
    if (config.method?.toUpperCase() === 'POST') {
      if (!config.headers) config.headers = {} as AxiosRequestConfig['headers'];
      if (!(config.headers as Record<string, string>)['Idempotency-Key']) {
        (config.headers as Record<string, string>)['Idempotency-Key'] = uuidv4();
      }
    }
    return config;
  });

  instance.interceptors.response.use(
    (r) => r,
    (error) => {
      if (error.response?.status === 429) {
        return Promise.reject({ error: { code: 'RATE_LIMIT' } } as ApiError);
      }
      return Promise.reject(error);
    }
  );

  return instance;
}

const API_BASE = (import.meta as any)?.env?.VITE_API_BASE || '/';
export const api = createApiClient(API_BASE);

export async function createTicket(body: {
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
}): Promise<Ticket> {
  const res = await api.post<Ticket>('/api/tickets', body);
  return res.data;
}

export async function listTickets(params: {
  q?: string;
  limit?: number;
  offset?: number;
  status?: string;
  assigneeId?: string;
}): Promise<Paginated<Ticket>> {
  const res = await api.get<Paginated<Ticket>>('/api/tickets', { params });
  return res.data;
}

export async function getTicket(id: string): Promise<Ticket> {
  const res = await api.get<Ticket>(`/api/tickets/${id}`);
  return res.data;
}

export async function patchTicket(id: string, changes: Partial<Omit<Ticket, 'id' | 'createdAt' | 'updatedAt'>> & { version: number }): Promise<Ticket> {
  try {
    const res = await api.patch<Ticket>(`/api/tickets/${id}`, changes, {
      headers: { 'If-Match': String(changes.version) }
    });
    return res.data;
  } catch (e: any) {
    if (e?.response?.status === 409) {
      throw { error: { code: 'CONFLICT', message: 'Stale version' } } satisfies ApiError;
    }
    throw e;
  }
}

export async function postComment(ticketId: string, body: { body: string }): Promise<Comment> {
  const res = await api.post<Comment>(`/api/tickets/${ticketId}/comments`, body);
  return res.data;
}


