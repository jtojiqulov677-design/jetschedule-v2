export interface User {
  id: string;
  email: string;
  schoolName: string;
  role: 'admin' | 'teacher';
  createdAt: string;
}

interface StoredUser extends User {
  passwordHash: string;
}

const USERS_KEY = 'jetschedule_users';
const SESSION_KEY = 'jetschedule_session';

// Simple hash using btoa (not cryptographically secure — placeholder for real backend)
export function hashPassword(password: string): string {
  return btoa(encodeURIComponent(password) + ':jetschedule_salt');
}

export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

function getStoredUsers(): StoredUser[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveStoredUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function findUserByEmail(email: string): StoredUser | undefined {
  return getStoredUsers().find((u) => u.email.toLowerCase() === email.toLowerCase());
}

export function createUser(
  schoolName: string,
  email: string,
  password: string
): { user: User; error?: never } | { user?: never; error: string } {
  const existing = findUserByEmail(email);
  if (existing) {
    return { error: 'emailExists' };
  }

  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    email: email.toLowerCase(),
    schoolName,
    role: 'admin',
    createdAt: new Date().toISOString(),
    passwordHash: hashPassword(password),
  };

  const users = getStoredUsers();
  users.push(newUser);
  saveStoredUsers(users);

  const { passwordHash: _, ...user } = newUser;
  return { user };
}

export function authenticateUser(
  email: string,
  password: string
): { user: User; error?: never } | { user?: never; error: string } {
  const stored = findUserByEmail(email);
  if (!stored) {
    return { error: 'userNotFound' };
  }
  if (!verifyPassword(password, stored.passwordHash)) {
    return { error: 'wrongPassword' };
  }
  const { passwordHash: _, ...user } = stored;
  return { user };
}

export function createSession(user: User) {
  const sessionData = JSON.stringify(user);
  // Set cookie (accessible in middleware)
  document.cookie = `${SESSION_KEY}=${encodeURIComponent(sessionData)}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
  // Also store in localStorage for quick client reads
  localStorage.setItem(SESSION_KEY, sessionData);
}

export function getSession(): User | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // fall through
  }
  return null;
}

export function destroySession() {
  if (typeof window === 'undefined') return;
  document.cookie = `${SESSION_KEY}=; path=/; max-age=0`;
  localStorage.removeItem(SESSION_KEY);
}
