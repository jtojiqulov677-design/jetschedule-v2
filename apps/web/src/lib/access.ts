// Who may use the platform.
//
// ADMIN_EMAILS (comma-separated) names the platform administrators. When it is
// set, a new account starts as "pending" and can work only after an
// administrator lets it in; administrators themselves are always let in.
// When it is empty (local development), registration is open as before.

export type AccountStatus = 'active' | 'pending' | 'blocked';

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isPlatformAdmin(email: string): boolean {
  return adminEmails().includes(email.toLowerCase());
}

export function approvalRequired(): boolean {
  return adminEmails().length > 0;
}

/** The state that counts right now, from the stored one and the current settings. */
export function effectiveStatus(email: string, stored: string): AccountStatus {
  if (isPlatformAdmin(email)) return 'active';
  if (stored === 'blocked') return 'blocked';
  if (stored === 'pending' && approvalRequired()) return 'pending';
  return 'active';
}
