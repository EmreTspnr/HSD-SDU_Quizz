import axios from 'axios';

const ADMIN_KEY_STORAGE_KEY = 'hsd-quizz:admin-key';
let inMemoryAdminKey = '';

export function getAdminKey(): string {
  if (inMemoryAdminKey) {
    return inMemoryAdminKey;
  }
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const stored = window.sessionStorage.getItem(ADMIN_KEY_STORAGE_KEY) ?? '';
      if (stored) {
        inMemoryAdminKey = stored;
      }
      return stored;
    }
  } catch {
    return inMemoryAdminKey;
  }
  return inMemoryAdminKey;
}

export function setAdminKey(key: string): void {
  const trimmed = key.trim();
  inMemoryAdminKey = trimmed;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      if (trimmed) {
        window.sessionStorage.setItem(ADMIN_KEY_STORAGE_KEY, trimmed);
      } else {
        window.sessionStorage.removeItem(ADMIN_KEY_STORAGE_KEY);
      }
    }
  } catch {
    // Fallback already recorded in memory
  }
}

export function clearAdminKey(): void {
  inMemoryAdminKey = '';
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(ADMIN_KEY_STORAGE_KEY);
    }
  } catch {
    // Fallback already cleared in memory
  }
}

export function isAdminUnauthorizedError(err: unknown): boolean {
  if (axios.isAxiosError(err)) {
    return err.response?.status === 401;
  }
  if (err && typeof err === 'object' && 'response' in err) {
    const response = (err as { response?: { status?: unknown } }).response;
    return response?.status === 401;
  }
  return false;
}
