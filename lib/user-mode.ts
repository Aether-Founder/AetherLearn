/**
 * User mode helpers.
 *
 * `userRole` is stored in `users.preferences.userRole` ('student' |
 * 'professional'). Phase 3 of docs/UNIVERSAL_APP_PLAN.md extends this into
 * the full allround/student/professional mode system.
 */

export type UserRole = 'student' | 'professional';

export function getUserRole(profile: any): UserRole | null {
  const role = (profile?.preferences as any)?.userRole;
  return role === 'student' || role === 'professional' ? role : null;
}
