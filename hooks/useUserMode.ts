'use client';

import { useUserProfile } from './useAuth';
import { getUserMode, type UserMode } from '@/lib/user-mode';

/**
 * Resolves the user's mode (allround | student | professional) from their
 * profile. Defaults to 'allround' while loading or when unset.
 */
export function useUserMode(): { mode: UserMode; loading: boolean } {
  const { profile, loading } = useUserProfile();
  return { mode: getUserMode(profile), loading };
}
