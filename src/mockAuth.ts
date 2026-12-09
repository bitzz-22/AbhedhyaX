import { Role } from './types';

export const ROLE_STORAGE_KEY = 'abhedyax.mockRole';
export const SESSION_STORAGE_KEY = 'abhedyax.sessionToken';
export const SESSION_DATA_STORAGE_KEY = 'abhedyax.sessionData';

export interface StoredSession {
  username: string;
  role: Role;
  displayName?: string;
  walletAddress?: string | null;
  identityStatus?: string;
}

export const getStoredRole = (): Role | null => {
  if (typeof window === 'undefined') return null;
  const value = window.localStorage.getItem(ROLE_STORAGE_KEY) as Role | null;
  return value && ['ADMIN', 'AUDITOR', 'USER'].includes(value) ? value : null;
};

export const rolePath = (role: Role) => `/${role.toLowerCase()}`;

export const getStoredSession = (): StoredSession | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_DATA_STORAGE_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as StoredSession;
    return session && ['ADMIN', 'AUDITOR', 'USER'].includes(session.role) ? session : null;
  } catch {
    return null;
  }
};
