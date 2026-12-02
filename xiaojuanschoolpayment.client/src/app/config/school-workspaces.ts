import type { Type } from '@angular/core';

/**
 * Schools that open in the one-window school workspace (`/admin/school?schoolId=…`): quote, page content, quote image
 * and school files under one header (user request 2026-12-02). CIA is the pilot; the other schools keep the older
 * separate screens until the user has confirmed the CIA layout. Add a school here only with its quote component.
 */
export interface SchoolWorkspaceEntry {
  key: string;
  shortName: string;
  city: string;
  /** Public page path; also the key of its quote switch in `QUOTE_PAGES`. */
  publicPath: string;
  /** Normalized school-name fragment (lowercase, letters and digits only). */
  nameToken: string;
  /** The public page component; the workspace shows only its quote section. */
  loadPage: () => Promise<Type<unknown>>;
}

export const SCHOOL_WORKSPACES: readonly SchoolWorkspaceEntry[] = [
  {
    key: 'cia',
    shortName: 'CIA',
    city: '宿务',
    publicPath: '/philippines-study/cebu/cia-cebu-international-academy',
    nameToken: 'ciacebuinternationalacademy',
    loadPage: () => import('../pages/philippines/cia-school/cia-school.component').then(m => m.CiaSchoolComponent),
  },
];

export function normalizeWorkspaceName(name: string): string {
  return (name ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function schoolWorkspaceFor(schoolName: string): SchoolWorkspaceEntry | undefined {
  const normalized = normalizeWorkspaceName(schoolName);
  return SCHOOL_WORKSPACES.find(entry => normalized.includes(entry.nameToken));
}
