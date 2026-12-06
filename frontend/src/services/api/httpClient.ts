import axios from 'axios';
import { getAdminKey } from './adminAuth';

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL?.trim() || 'http://localhost:8000/api/v1';

const rawSocketUrl = import.meta.env.VITE_SOCKET_URL?.trim();
export const SOCKET_BASE_URL =
  rawSocketUrl === undefined ? 'http://localhost:8000' : rawSocketUrl;

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
  },
});

httpClient.interceptors.request.use((config) => {
  const adminKey = getAdminKey();
  if (adminKey && !config.headers.has('X-Admin-Key')) {
    config.headers.set('X-Admin-Key', adminKey);
  }
  return config;
});

export function extractApiErrorMessage(err: unknown, fallback: string): string {
  if (!axios.isAxiosError(err)) {
    return fallback;
  }

  const messageText = typeof err.message === 'string' ? err.message.toLowerCase() : '';
  if (err.code === 'ECONNABORTED' || messageText.includes('timeout')) {
    return 'Sunucu yanıt süresi doldu. Backend veya veritabanı bağlantısını kontrol et.';
  }

  if (!err.response) {
    return 'Backend sunucusuna ulaşılamadı. Sunucunun çalıştığından ve VITE_API_URL ayarından emin ol.';
  }

  const { status, data } = err.response;
  if (status === 401) {
    return 'Yönetici şifresi geçersiz veya eksik. Lütfen tekrar giriş yap.';
  }
  const payload =
    data && typeof data === 'object'
      ? (data as { detail?: unknown; message?: unknown })
      : undefined;

  if (typeof payload?.detail === 'string' && payload.detail.trim()) {
    return payload.detail.trim();
  }

  if (Array.isArray(payload?.detail) && payload.detail.length > 0) {
    const first = payload.detail[0] as
      | { msg?: unknown; message?: unknown }
      | string
      | undefined;
    if (typeof first === 'string' && first.trim()) {
      return first.trim();
    }
    if (first && typeof first === 'object') {
      if (typeof first.msg === 'string' && first.msg.trim()) {
        return first.msg.trim();
      }
      if (typeof first.message === 'string' && first.message.trim()) {
        return first.message.trim();
      }
    }
  }

  if (typeof payload?.message === 'string' && payload.message.trim()) {
    return payload.message.trim();
  }

  if (status >= 500) {
    return `Sunucu veya veritabanı hatası oluştu (HTTP ${status}). Backend ve MongoDB bağlantısını kontrol et.`;
  }

  if (typeof data === 'string' && data.trim()) {
    return data.trim();
  }

  return fallback;
}
