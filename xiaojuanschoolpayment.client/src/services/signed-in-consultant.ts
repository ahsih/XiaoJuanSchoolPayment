import { SidaConsultantName, consultantForAccountName } from '../app/components/sida-consultants';
import { AuthService } from './auth.service';

const EMPLOYEE_ROLES = ['admin', 'manager', 'staff'];

/**
 * The consultant behind the signed-in employee account (owner decision 2026-12-02), so every quote calculator prints
 * that employee's phone and WeChat QR code by default. Undefined on the server (prerender), for public visitors and
 * for student accounts, who keep today's rota.
 */
export function signedInConsultant(auth: AuthService): SidaConsultantName | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    if (!auth.isAuthenticated()) return undefined;
    const roles = auth.getRoles().map(role => role.toLowerCase());
    if (!roles.some(role => EMPLOYEE_ROLES.includes(role))) return undefined;
    return consultantForAccountName(auth.getDisplayName(), roles.includes('admin'));
  } catch {
    return undefined;
  }
}

/**
 * A calculator's default consultant name: the signed-in employee's consultant when that consultant is in the
 * calculator's own list, otherwise the list's first item (today's rota), as before.
 */
export function defaultQuoteConsultantName(items: readonly { name: string }[], auth: AuthService): string {
  const own = signedInConsultant(auth);
  return (own && items.find(item => item.name === own)?.name) ?? items[0]?.name ?? '';
}
