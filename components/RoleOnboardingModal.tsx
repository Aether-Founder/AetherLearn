'use client';

import { useState } from 'react';
import { GraduationCap, Briefcase } from 'lucide-react';
import { updateUserProfile } from '@/lib/supabase/auth';
import { useTranslation } from '@/lib/useTranslation';

export type UserRole = 'student' | 'professional';

export function getUserRole(profile: any): UserRole | null {
  const role = (profile?.preferences as any)?.userRole;
  return role === 'student' || role === 'professional' ? role : null;
}

export async function saveUserRole(profile: any, role: UserRole): Promise<void> {
  const existing =
    profile?.preferences && typeof profile.preferences === 'object' && !Array.isArray(profile.preferences)
      ? profile.preferences
      : {};
  const { error } = await updateUserProfile({
    preferences: { ...existing, userRole: role },
  } as any);
  if (error) throw error instanceof Error ? error : new Error('Failed to save role');
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('aether:profile-updated'));
  }
}

export function RoleOnboardingModal({
  profile,
  onComplete,
  onSkip,
}: {
  profile: any;
  onComplete: (role: UserRole) => void;
  onSkip?: () => void;
}) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState<UserRole | null>(null);

  const choose = async (role: UserRole) => {
    setLoading(role);
    try {
      await saveUserRole(profile, role);
      onComplete(role);
    } catch (e) {
      console.error('Failed to save user role:', e);
      setLoading(null);
    }
  };

  const optionClass = (role: UserRole) =>
    `flex items-start gap-4 rounded-xl border p-5 text-left transition-all ${
      loading === role
        ? 'border-foreground bg-secondary/60'
        : 'border-border bg-background hover:border-foreground/40 hover:bg-secondary/50'
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-border bg-background p-6 shadow-2xl">
        <div className="mb-5 text-center">
          <h2 className="font-display text-2xl font-semibold">
            {t('role_modal_title', 'What describes you best?')}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('role_modal_desc', 'This tailors your home page. You can change it anytime in Settings.')}
          </p>
        </div>

        <div className="my-6 grid gap-3">
          <button
            type="button"
            onClick={() => choose('student')}
            disabled={loading !== null}
            className={optionClass('student')}
          >
            <GraduationCap className="mt-0.5 h-6 w-6 shrink-0 text-foreground" />
            <span>
              <span className="block text-[15px] font-semibold">
                {t('role_student', 'Student')}
              </span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">
                {t('role_student_desc', 'I study subjects and track my progress.')}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => choose('professional')}
            disabled={loading !== null}
            className={optionClass('professional')}
          >
            <Briefcase className="mt-0.5 h-6 w-6 shrink-0 text-foreground" />
            <span>
              <span className="block text-[15px] font-semibold">
                {t('role_professional', 'Professional')}
              </span>
              <span className="mt-0.5 block text-[13px] text-muted-foreground">
                {t('role_professional_desc', 'I work and mainly use the book library.')}
              </span>
            </span>
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-border pt-4">
          {onSkip ? (
            <button
              type="button"
              onClick={onSkip}
              disabled={loading !== null}
              className="rounded-md px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              {t('skip', 'Skip')}
            </button>
          ) : (
            <div />
          )}
          {loading && <span className="text-xs text-muted-foreground">{t('saving', 'Saving…')}</span>}
        </div>
      </div>
    </div>
  );
}
