/**
 * User mode helpers.
 *
 * Mode is stored in `users.preferences.userMode`:
 *   'allround' (default) | 'student' | 'professional'
 *
 * Legacy `preferences.userRole` ('student' | 'professional') is migrated
 * on read. See docs/UNIVERSAL_APP_PLAN.md.
 */

export type UserMode = 'allround' | 'student' | 'professional';
export type UserRole = 'student' | 'professional';

export const USER_MODES: UserMode[] = ['allround', 'student', 'professional'];

/** Resolve the effective mode, migrating legacy userRole. Defaults to allround. */
export function getUserMode(profile: any): UserMode {
  const prefs = profile?.preferences;
  if (prefs && typeof prefs === 'object' && !Array.isArray(prefs)) {
    const mode = (prefs as Record<string, unknown>).userMode;
    if (mode === 'allround' || mode === 'student' || mode === 'professional') {
      return mode;
    }
    const legacy = (prefs as Record<string, unknown>).userRole;
    if (legacy === 'student' || legacy === 'professional') {
      return legacy;
    }
  }
  return 'allround';
}

/** Legacy helper — kept for existing callers (homepage, profile page). */
export function getUserRole(profile: any): UserRole | null {
  const mode = getUserMode(profile);
  return mode === 'allround' ? null : mode;
}
