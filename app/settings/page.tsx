'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { AppShell, PageHeader } from '@/components/AppShell';
import { Panel, Field, inputClass } from '@/components/ui-kit';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { supabase as browserClient } from '@/lib/supabase/client';
import { useTranslation } from '@/lib/useTranslation';
import { LANGUAGE_REGISTRY } from '@/lib/i18n-config';
import { useTheme } from 'next-themes';
import { openThemePicker } from '@/components/ThemeSelectionModal';
import { useNavbarPreferences } from '@/hooks/useNavbarPreferences';
import { useUser } from '@/hooks/useAuth';
import { useActivityTracking } from '@/hooks/useActivityTracking';
import { getUserMode, type UserMode } from '@/lib/user-mode';
import { invalidateGamificationCache } from '@/lib/gamification';
import { SubjectSelection } from '@/components/onboarding/SubjectSelection';
import { getSubjectsForCountryAndLevel, type Subject } from '@/lib/curriculum-mapping';
import {
  Upload,
  Check,
  X,
  Save,
  RotateCcw,
  User,
  Palette,
  Layout,
  BarChart3,
  Shield,
  Accessibility,
  Loader2,
  Globe,
  Layers,
  BookOpen,
  Gamepad2,
  Crown,
} from 'lucide-react';
import { PLANS } from '@/lib/plans';

const supabase = browserClient as any;

type SettingsSection =
  | 'profile'
  | 'mode'
  | 'subjects'
  | 'appearance'
  | 'navigation'
  | 'statistics'
  | 'gamification'
  | 'plans'
  | 'account'
  | 'accessibility'
  | 'language';

function ActivityGraph() {
  const { t } = useTranslation();
  const { user } = useUser();
  const { getYearlyActivity } = useActivityTracking(user?.id);
  const [activityData, setActivityData] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      const data = getYearlyActivity();
      setActivityData(data);
    }
  }, [user, getYearlyActivity]);

  const maxSeconds = Math.max(...activityData.map(d => d.totalSeconds), 1);

  // Group by weeks for the graph
  const weeks: any[][] = [];
  for (let i = 0; i < activityData.length; i += 7) {
    weeks.push(activityData.slice(i, i + 7));
  }

  const getColor = (seconds: number, emoji?: 'happy' | 'neutral' | 'sad') => {
    if (seconds === 0 && !emoji) return 'bg-secondary';

    // Base color on emoji if present
    if (emoji === 'happy') {
      const intensity = Math.min(seconds / 3600, 4);
      const colors = [
        'bg-green-100 dark:bg-green-900',
        'bg-green-200 dark:bg-green-800',
        'bg-green-300 dark:bg-green-700',
        'bg-green-400 dark:bg-green-600',
        'bg-green-500 dark:bg-green-500',
      ];
      return colors[Math.floor(intensity)];
    } else if (emoji === 'neutral') {
      const intensity = Math.min(seconds / 3600, 4);
      const colors = [
        'bg-yellow-100 dark:bg-yellow-900',
        'bg-yellow-200 dark:bg-yellow-800',
        'bg-yellow-300 dark:bg-yellow-700',
        'bg-yellow-400 dark:bg-yellow-600',
        'bg-yellow-500 dark:bg-yellow-500',
      ];
      return colors[Math.floor(intensity)];
    } else if (emoji === 'sad') {
      const intensity = Math.min(seconds / 3600, 4);
      const colors = [
        'bg-red-100 dark:bg-red-900',
        'bg-red-200 dark:bg-red-800',
        'bg-red-300 dark:bg-red-700',
        'bg-red-400 dark:bg-red-600',
        'bg-red-500 dark:bg-red-500',
      ];
      return colors[Math.floor(intensity)];
    }

    // Default green for study time without emoji
    const intensity = Math.min(seconds / 3600, 4);
    const colors = [
      'bg-green-100 dark:bg-green-900',
      'bg-green-200 dark:bg-green-800',
      'bg-green-300 dark:bg-green-700',
      'bg-green-400 dark:bg-green-600',
      'bg-green-500 dark:bg-green-500',
    ];
    return colors[Math.floor(intensity)];
  };

  const getEmojiIcon = (emoji?: 'happy' | 'neutral' | 'sad') => {
    if (emoji === 'happy') return '😊';
    if (emoji === 'neutral') return '😐';
    if (emoji === 'sad') return '😢';
    return '';
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {t('settings_activity_desc')}
      </p>
      <div className="overflow-x-auto">
        <div className="flex gap-1">
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="flex flex-col gap-1">
              {week.map((day) => (
                <div
                  key={day.date}
                  className={`w-3 h-3 rounded-sm ${getColor(day.totalSeconds, day.emoji)} relative`}
                  title={`${day.date}: ${Math.floor(day.totalSeconds / 60)} ${t('settings_minutes')} ${day.emoji ? getEmojiIcon(day.emoji) : ''}`}
                >
                  {day.emoji && (
                    <span className="absolute inset-0 flex items-center justify-center text-[8px]">
                      {getEmojiIcon(day.emoji)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{t('settings_no_activity')}</span>
          <div className="w-3 h-3 rounded-sm bg-secondary" />
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{t('settings_emoji_happy')}</span>
          <div className="flex gap-1">
            <div className="w-3 h-3 rounded-sm bg-green-100 dark:bg-green-900" />
            <div className="w-3 h-3 rounded-sm bg-green-200 dark:bg-green-800" />
            <div className="w-3 h-3 rounded-sm bg-green-300 dark:bg-green-700" />
            <div className="w-3 h-3 rounded-sm bg-green-400 dark:bg-green-600" />
            <div className="w-3 h-3 rounded-sm bg-green-500 dark:bg-green-500" />
          </div>
          <span>{t('settings_more_time')}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{t('settings_emoji_neutral')}</span>
          <div className="flex gap-1">
            <div className="w-3 h-3 rounded-sm bg-yellow-100 dark:bg-yellow-900" />
            <div className="w-3 h-3 rounded-sm bg-yellow-200 dark:bg-yellow-800" />
            <div className="w-3 h-3 rounded-sm bg-yellow-300 dark:bg-yellow-700" />
            <div className="w-3 h-3 rounded-sm bg-yellow-400 dark:bg-yellow-600" />
            <div className="w-3 h-3 rounded-sm bg-yellow-500 dark:bg-yellow-500" />
          </div>
          <span>{t('settings_more_time')}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{t('settings_emoji_sad')}</span>
          <div className="flex gap-1">
            <div className="w-3 h-3 rounded-sm bg-red-100 dark:bg-red-900" />
            <div className="w-3 h-3 rounded-sm bg-red-200 dark:bg-red-800" />
            <div className="w-3 h-3 rounded-sm bg-red-300 dark:bg-red-700" />
            <div className="w-3 h-3 rounded-sm bg-red-400 dark:bg-red-600" />
            <div className="w-3 h-3 rounded-sm bg-red-500 dark:bg-red-500" />
          </div>
          <span>{t('settings_more_time')}</span>
        </div>
      </div>
    </div>
  );
}

export default function InstellingenPage() {
  const { t, currentLanguage, changeLanguage } = useTranslation();
  const { theme, setTheme } = useTheme();
  const {
    visibility,
    toggleVisibility,
    resetToDefaults,
    PAGE_LABELS,
    loading: navLoading,
  } = useNavbarPreferences();
  const [activeSection, setActiveSection] = useState<SettingsSection>('profile');
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [classLevel, setClassLevel] = useState('');
  const [track, setTrack] = useState('');
  const [gradeYear, setGradeYear] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [gamificationEnabled, setGamificationEnabled] = useState(false);
  const [showOnLeaderboard, setShowOnLeaderboard] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  // Language and Educational Level State
  const [languageCode, setLanguageCode] = useState('nl');
  const [educationalLevel, setEducationalLevel] = useState('middle-school');
  const [countryCode, setCountryCode] = useState('');
  const [userMode, setUserMode] = useState<UserMode>('allround');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [preferencesSaving, setPreferencesSaving] = useState(false);

  useEffect(() => {
    fetchUserProfile();
  }, []);

  const fetchUserProfile = async () => {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (!authUser) return;

    setUser(authUser);

    const { data: profileData } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.id)
      .single();

    if (profileData) {
      setProfile(profileData);
      setName(profileData.full_name || '');
      setUsername(profileData.username || '');
      setBio(profileData.bio || '');
      setClassLevel(profileData.grade_level || '');
      setTrack(profileData.track || '');
      setGradeYear(profileData.grade_confirmed_year || '');
      setAvatarUrl(profileData.avatar_url || '');
      setAvatarPreview(profileData.avatar_url || '');
      setGamificationEnabled(profileData.gamification_enabled || false);
      setShowOnLeaderboard((profileData as any).show_on_leaderboard || false);
      
      // Load new internationalization preferences (if they exist after migration)
      const savedLang = profileData.language_code;
      setLanguageCode(
        savedLang && LANGUAGE_REGISTRY.some((l) => l.code === savedLang) ? savedLang : 'en'
      );
      setEducationalLevel(profileData.educational_level || 'middle-school');
      setCountryCode(profileData.country_code || '');
      setUserMode(getUserMode(profileData));
      setSelectedSubjects(
        Array.isArray(profileData.selected_subjects)
          ? profileData.selected_subjects
          : []
      );
    }
    setLoading(false);
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      const preview = URL.createObjectURL(file);
      setAvatarPreview(preview);
    }
  };

  const handleAvatarUpload = async () => {
    if (!avatarFile || !user) return;

    setUploading(true);
    try {
      const fileExt = avatarFile.name.split('.').pop();
      const fileName = `${user.id}-${Date.now()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, avatarFile);

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from('avatars').getPublicUrl(filePath);

      setAvatarUrl(publicUrl);
      setAvatarPreview(publicUrl);
      setAvatarFile(null);
    } catch (error) {
      console.error('Avatar upload failed:', error);
      setSaveMessage({ type: 'error', text: t('settings_avatar_upload_failed') });
    } finally {
      setUploading(false);
    }
  };

  const handleAvatarRemove = async () => {
    if (!avatarUrl) return;

    try {
      const filePath = avatarUrl.split('/').pop();
      if (filePath) {
        await supabase.storage.from('avatars').remove([`avatars/${filePath}`]);
      }
      setAvatarUrl('');
      setAvatarPreview('');
      setAvatarFile(null);
    } catch (error) {
      console.error('Avatar removal failed:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    setSaveMessage(null);

    try {
      // Merge userMode into the preferences JSON without dropping other keys.
      // Migrate legacy userRole: the mode key supersedes it.
      const mergedPreferences =
        profile?.preferences && typeof profile.preferences === 'object' && !Array.isArray(profile.preferences)
          ? { ...(profile.preferences as Record<string, unknown>) }
          : {};
      mergedPreferences.userMode = userMode;
      delete mergedPreferences.userRole;

      const { error } = await supabase
        .from('users')
        .update({
          full_name: name,
          username: username,
          bio: bio,
          grade_level: classLevel,
          track: track,
          grade_confirmed_year: gradeYear,
          avatar_url: avatarUrl,
          gamification_enabled: gamificationEnabled,
          show_on_leaderboard: showOnLeaderboard,
          selected_subjects: selectedSubjects,
          preferences: mergedPreferences,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user?.id);

      if (error) throw error;

      window.dispatchEvent(new Event('aether:profile-updated'));
      invalidateGamificationCache();
      setSaveMessage({ type: 'success', text: t('settings_saved_success') });

      // Update local state
      setProfile({
        ...profile,
        full_name: name,
        username: username,
        bio: bio,
        grade_level: classLevel,
        track: track,
        grade_confirmed_year: gradeYear,
        avatar_url: avatarUrl,
        gamification_enabled: gamificationEnabled,
        show_on_leaderboard: showOnLeaderboard,
      });
    } catch (error) {
      console.error('Failed to save settings:', error);
      setSaveMessage({ type: 'error', text: t('settings_save_failed') });
    } finally {
      setLoading(false);
    }
  };

  const getInitials = () => {
    if (name)
      return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
    if (username) return username.slice(0, 2).toUpperCase();
    return '??';
  };

  const handlePasswordChange = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setSaveMessage({ type: 'error', text: t('settings_passwords_mismatch') });
      return;
    }

    if (passwordForm.newPassword.length < 6) {
      setSaveMessage({ type: 'error', text: t('settings_password_too_short') });
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordForm.newPassword,
      });

      if (error) throw error;

      setSaveMessage({ type: 'success', text: t('settings_password_changed') });
      setShowPasswordDialog(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error: any) {
      console.error('Password change error:', error);
      setSaveMessage({ type: 'error', text: t('settings_password_change_failed') });
    } finally {
      setLoading(false);
    }
  };

  const handlePreferencesSave = async () => {
    if (!user) return;

    setPreferencesSaving(true);
    setSaveMessage(null);

    try {
      // Update user profile with language and educational level preferences
      const { error } = await supabase
        .from('users')
        .update({
          language_code: languageCode,
          educational_level: educationalLevel,
          country_code: countryCode || null,
          updated_at: new Date().toISOString(),
        } as any)
        .eq('id', user.id);

      if (error) throw error;

      // Update localStorage for language preference
      if (typeof window !== 'undefined') {
        localStorage.setItem('aether_language', languageCode);
      }

      // Update the translation system
      changeLanguage(languageCode);

      setSaveMessage({ type: 'success', text: t('settings_preferences_saved') });
    } catch (error: any) {
      console.error('Failed to save preferences:', error);
      setSaveMessage({ type: 'error', text: t('settings_save_failed') });
    } finally {
      setPreferencesSaving(false);
    }
  };

  const availableSubjects: Subject[] = useMemo(
    () => getSubjectsForCountryAndLevel(countryCode || 'NL', educationalLevel as any),
    [countryCode, educationalLevel]
  );

  if (loading) {
    return (
      <AppShell>
        <PageHeader
          title={t('settings_title')}
          description={t('settings_description')}
        />
        <div className="mt-10 flex gap-8">
          <aside className="w-56 shrink-0">
            <div className="space-y-1">
              {Array.from({ length: 7 }).map((_, index) => (
                <div key={index} className="skeleton-line h-10 w-full rounded-lg"></div>
              ))}
            </div>
          </aside>
          <main className="flex-1 space-y-6">
            <div className="border border-border rounded-lg p-6 space-y-4">
              <div className="flex items-start gap-6">
                <div className="skeleton-circle h-24 w-24 rounded-full"></div>
                <div className="flex-1 space-y-3">
                  <div className="skeleton-line h-4 w-1/3 rounded"></div>
                  <div className="skeleton-line h-10 w-full rounded"></div>
                </div>
              </div>
            </div>
            <div className="border border-border rounded-lg p-6 space-y-4">
              <div className="skeleton-line h-6 w-1/4 rounded mb-4"></div>
              <div className="space-y-3">
                <div className="skeleton-line h-4 w-1/3 rounded"></div>
                <div className="skeleton-line h-10 w-full rounded"></div>
                <div className="skeleton-line h-4 w-1/3 rounded"></div>
                <div className="skeleton-line h-10 w-full rounded"></div>
              </div>
            </div>
          </main>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        title={t('settings_title')}
        description={t('settings_description')}
      />

      <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-[224px_1fr]">
        {/* Sidebar Navigation */}
        <aside className="md:w-56 md:shrink-0">
          <nav className="flex gap-1 overflow-x-auto pb-2 md:flex-col md:space-y-1 md:overflow-visible md:pb-0 md:sticky md:top-24 [&>button]:shrink-0 [&>button]:whitespace-nowrap [&>button]:w-auto md:[&>button]:w-full">
            <button
              onClick={() => setActiveSection('profile')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                activeSection === 'profile'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <User className="h-4 w-4" />
              {t('settings_profile')}
            </button>
            <button
              onClick={() => setActiveSection('mode')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                activeSection === 'mode'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <Layers className="h-4 w-4" />
              {t('settings_mode', 'Mode')}
            </button>
            <button
              onClick={() => setActiveSection('subjects')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                activeSection === 'subjects'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              {t('settings_subjects', 'Subjects')}
            </button>
            <button
              onClick={() => {
                setActiveSection('appearance');
                openThemePicker();
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                activeSection === 'appearance'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <Palette className="h-4 w-4" />
              {t('settings_appearance')}
            </button>
            <button
              onClick={() => setActiveSection('navigation')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                activeSection === 'navigation'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <Layout className="h-4 w-4" />
              {t('settings_navigation')}
            </button>
            <button
              onClick={() => setActiveSection('statistics')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                activeSection === 'statistics'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              {t('settings_statistics')}
            </button>
            <button
              onClick={() => setActiveSection('gamification')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                activeSection === 'gamification'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <Gamepad2 className="h-4 w-4" />
              {t('settings_gamification', 'Gamification')}
            </button>
            <button
              onClick={() => setActiveSection('plans')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                activeSection === 'plans'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <Crown className="h-4 w-4" />
              {t('settings_plans', 'Plans')}
            </button>
            <button
              onClick={() => setActiveSection('account')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                activeSection === 'account'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <Shield className="h-4 w-4" />
              {t('settings_account')}
            </button>
            <button
              onClick={() => setActiveSection('accessibility')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                activeSection === 'accessibility'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <Accessibility className="h-4 w-4" />
              {t('settings_accessibility')}
            </button>
            <button
              onClick={() => setActiveSection('language')}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium rounded-lg transition-colors ${
                activeSection === 'language'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              <Globe className="h-4 w-4" />
              {t('settings_language_level')}
            </button>
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1">
          {activeSection === 'profile' && (
            <Panel title={t('settings_profile')}>
              <div className="space-y-6">
                {/* Avatar Upload */}
                <div className="flex items-start gap-6">
                  <div className="relative">
                    {avatarPreview ? (
                      <img
                        src={avatarPreview}
                        alt="Avatar"
                        className="h-24 w-24 rounded-full object-cover border-2 border-border"
                      />
                    ) : (
                      <div className="h-24 w-24 rounded-full bg-secondary flex items-center justify-center border-2 border-border">
                        <span className="text-2xl font-semibold">{getInitials()}</span>
                      </div>
                    )}
                    {avatarUrl && (
                      <button
                        onClick={handleAvatarRemove}
                        className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex-1 space-y-3">
                    <div>
                      <Label htmlFor="avatar-upload">{t('settings_profile_photo')}</Label>
                      <Input
                        id="avatar-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarChange}
                        className="mt-1"
                      />
                    </div>
                    {avatarFile && (
                      <div className="flex gap-2">
                        <Button onClick={handleAvatarUpload} disabled={uploading} size="sm">
                          <Upload className="mr-2 h-4 w-4" />
                          {uploading ? t('settings_uploading') : t('settings_upload')}
                        </Button>
                        <Button
                          onClick={() => {
                            setAvatarFile(null);
                            setAvatarPreview(avatarUrl);
                          }}
                          variant="outline"
                          size="sm"
                        >
                          {t('cancel')}
                        </Button>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">{t('settings_avatar_hint')}</p>
                  </div>
                </div>

                {/* Basic Info */}
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label={t('settings_name')}>
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t('settings_full_name_placeholder')}
                    />
                  </Field>
                  <Field label={t('settings_username')}>
                    <Input
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder={t('settings_username')}
                    />
                  </Field>
                </div>

                <Field label={t('settings_bio')}>
                  <Textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder={t('settings_bio_placeholder')}
                    rows={3}
                  />
                </Field>

                {/* School Info */}
                <div className="grid gap-4 md:grid-cols-2">
                  <Field label={t('settings_class')}>
                    <Input
                      value={classLevel}
                      onChange={(e) => setClassLevel(e.target.value)}
                      placeholder={t('settings_class_placeholder')}
                    />
                  </Field>
                  <Field label={t('settings_profile')}>
                    <select
                      className={inputClass}
                      value={track}
                      onChange={(e) => setTrack(e.target.value)}
                    >
                      <option value="">{t('settings_choose_profile')}</option>
                      <option value="nt">{t('settings_track_nt')}</option>
                      <option value="ng">{t('settings_track_ng')}</option>
                      <option value="em">{t('settings_track_em')}</option>
                      <option value="cm">{t('settings_track_cm')}</option>
                    </select>
                  </Field>
                </div>

                <Field label={t('settings_school_year')}>
                  <Input
                    value={gradeYear}
                    onChange={(e) => setGradeYear(e.target.value)}
                    placeholder={t('settings_school_year_placeholder')}
                  />
                </Field>

              </div>
            </Panel>
          )}

          {activeSection === 'mode' && (
            <Panel title={t('settings_mode', 'Mode')}>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {t(
                    'settings_mode_desc',
                    'Choose what the top navigation shows. Everything stays reachable via search and direct links.'
                  )}
                </p>
                <div className="grid gap-3">
                  {(
                    [
                      ['allround', 'settings_mode_allround', 'settings_mode_allround_desc'],
                      ['student', 'settings_mode_student', 'settings_mode_student_desc'],
                      ['professional', 'settings_mode_professional', 'settings_mode_professional_desc'],
                    ] as const
                  ).map(([value, labelKey, descKey]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setUserMode(value)}
                      className={`flex items-start gap-3 p-4 rounded-lg border text-left transition-all ${
                        userMode === value
                          ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
                          : 'border-border bg-background hover:bg-secondary/50'
                      }`}
                    >
                      <div
                        className={`mt-0.5 flex-shrink-0 h-5 w-5 rounded-full border-2 flex items-center justify-center ${
                          userMode === value ? 'border-primary bg-primary' : 'border-muted-foreground'
                        }`}
                      >
                        {userMode === value && <Check className="h-3 w-3 text-white" />}
                      </div>
                      <div className="min-w-0">
                        <div className="font-semibold">{t(labelKey, value)}</div>
                        <div className="mt-1 text-sm text-muted-foreground">
                          {t(descKey, '')}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </Panel>
          )}

          {activeSection === 'subjects' && (
            <Panel title={t('settings_subjects', 'Subjects')}>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {t(
                    'settings_subjects_desc',
                    'Pick the subjects you care about. This only personalizes suggestions — all content stays available.'
                  )}
                </p>
                <SubjectSelection
                  subjects={availableSubjects}
                  selectedSubjects={selectedSubjects}
                  onSubjectsChange={setSelectedSubjects}
                />
              </div>
            </Panel>
          )}

          {activeSection === 'appearance' && (
            <Panel title={t('settings_preferences')}>
              <div className="space-y-4">
                <Field label={t('settings_color_theme')}>
                  <Button variant="outline" size="sm" onClick={openThemePicker}>
                    <Palette className="h-4 w-4 mr-2" />
                    {t('settings_choose_theme')}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('settings_theme_desc')}
                  </p>
                </Field>
                <Field label={t('settings_theme')}>
                  <select
                    className={inputClass}
                    value={theme}
                    onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'system')}
                  >
                    <option value="system">{t('settings_theme_system')}</option>
                    <option value="light">{t('settings_theme_light')}</option>
                    <option value="dark">{t('settings_theme_dark')}</option>
                  </select>
                </Field>

                <Field label={t('settings_language')}>
                  <select
                    className={inputClass}
                    value={currentLanguage}
                    onChange={(e) => changeLanguage(e.target.value as any)}
                  >
                    <option value="nl">Nederlands</option>
                    <option value="en">English</option>
                    <option value="ru">Русский</option>
                    <option value="zh">中文</option>
                    <option value="fr">Français</option>
                    <option value="es">Español</option>
                    <option value="ar">العربية</option>
                    <option value="de">Deutsch</option>
                    <option value="ja">日本語</option>
                    <option value="ko">한국어</option>
                    <option value="hi">हिन्दी</option>
                    <option value="pt">Português</option>
                    <option value="it">Italiano</option>
                    <option value="tr">Türkçe</option>
                    <option value="id">Bahasa Indonesia</option>
                    <option value="vi">Tiếng Việt</option>
                    <option value="th">ไทย</option>
                    <option value="pl">Polski</option>
                    <option value="uk">Українська</option>
                  </select>
                </Field>
              </div>
            </Panel>
          )}

          {activeSection === 'navigation' && (
            <Panel title={t('settings_navbar')}>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {t('settings_navbar_desc')}
                </p>
                <div className="grid gap-3 md:grid-cols-2">
                  {Object.entries(PAGE_LABELS).filter(([key]) => key !== 'research').map(([key, label]) => (
                    <label key={key} className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={visibility[key]}
                        onChange={() => toggleVisibility(key as any)}
                        className="h-4 w-4 rounded border-zinc-700 bg-zinc-800 text-amber-500 focus:ring-amber-500 focus:ring-offset-zinc-900"
                      />
                      <span className="text-sm">{label}</span>
                    </label>
                  ))}
                </div>
                <Button variant="outline" size="sm" onClick={resetToDefaults} className="mt-2">
                  <RotateCcw className="mr-2 h-4 w-4" />
                  {t('settings_reset_defaults')}
                </Button>
              </div>
            </Panel>
          )}

          {activeSection === 'statistics' && (
            <Panel title={t('settings_study_activity')}>
              <ActivityGraph />
            </Panel>
          )}

          {activeSection === 'gamification' && (
            <Panel title={t('settings_gamification', 'Gamification')}>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {t('settings_gamification_section_desc', 'Gamification starts automatically when you play a game. You can also control it manually here.')}
                </p>
                <Field label={t('settings_gamification_toggle')}>
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="gamification-toggle"
                      checked={gamificationEnabled}
                      onChange={(e) => setGamificationEnabled(e.target.checked)}
                      className="w-5 h-5 rounded border-zinc-700 bg-zinc-800 text-amber-500 focus:ring-amber-500 focus:ring-offset-zinc-900"
                    />
                    <label htmlFor="gamification-toggle" className="text-sm text-zinc-400">
                      {t('settings_gamification_enabled_label', 'Enable gamification')}
                    </label>
                  </div>
                  <p className="text-xs text-zinc-600 mt-1">
                    {t('settings_gamification_desc')}
                  </p>
                </Field>
                <Field label={t('settings_leaderboard_toggle', 'Show me on leaderboards')}>
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="leaderboard-toggle"
                      checked={showOnLeaderboard}
                      onChange={(e) => setShowOnLeaderboard(e.target.checked)}
                      className="w-5 h-5 rounded border-zinc-700 bg-zinc-800 text-amber-500 focus:ring-amber-500 focus:ring-offset-zinc-900"
                    />
                  </div>
                  <p className="text-xs text-zinc-600 mt-1">
                    {t('settings_leaderboard_desc', 'Let other students see your name and streaks on leaderboards. Requires gamification to be on.')}
                  </p>
                </Field>
              </div>
            </Panel>
          )}

          {activeSection === 'plans' && (
            <Panel title={t('settings_plans', 'Plans')}>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {t(
                    'settings_plans_desc',
                    'During the Temporarily Free Launch every feature is unlocked. These limits show what each plan will include.'
                  )}
                </p>
                <div className="grid gap-4 md:grid-cols-3">
                  {PLANS.map((plan) => (
                    <div
                      key={plan.id}
                      className={`rounded-lg border p-4 ${
                        plan.id === 'plus'
                          ? 'border-primary ring-1 ring-primary/30'
                          : 'border-border'
                      }`}
                    >
                      <div className="flex items-baseline justify-between">
                        <h3 className="font-semibold">{plan.name}</h3>
                        <span className="text-sm text-muted-foreground">
                          {plan.priceMonthly === 0
                            ? t('settings_plan_free', 'Free')
                            : `€${plan.priceMonthly.toFixed(2)}/${t('settings_plan_month', 'mo')}`}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {plan.priceMonthly > 0 &&
                          `€${plan.priceYearly.toFixed(2)}/${t('settings_plan_year', 'yr')} · `}
                        {t('settings_plan_current', 'Current plan')}
                      </p>
                      <ul className="mt-3 space-y-1.5">
                        {plan.highlights.map((h) => (
                          <li key={h} className="flex items-start gap-2 text-xs">
                            <Check className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </Panel>
          )}

          {activeSection === 'account' && (
            <Panel title={t('settings_account')}>
              <div className="space-y-4">
                <Field label={t('settings_email')}>
                  <Input type="email" value={user?.email || ''} disabled className="bg-muted" />
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('settings_email_immutable')}
                  </p>
                </Field>
                <Button variant="outline" size="sm" onClick={() => setShowPasswordDialog(true)}>
                  {t('settings_change_password')}
                </Button>
              </div>
            </Panel>
          )}

          {activeSection === 'language' && (
            <Panel title={t('settings_language_level')}>
              <div className="space-y-6">
                <p className="text-sm text-muted-foreground">
                  {t('settings_language_level_desc')}
                </p>

                {/* Language Selection */}
                <div>
                  <Label htmlFor="language-select">{t('settings_language')}</Label>
                  <select
                    id="language-select"
                    value={languageCode}
                    onChange={(e) => setLanguageCode(e.target.value)}
                    className={inputClass}
                  >
                    {LANGUAGE_REGISTRY.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.nativeName}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('settings_language_desc')}
                  </p>
                </div>

                {/* Educational Level Selection */}
                <div>
                  <Label htmlFor="educational-level-select">{t('settings_education_level')}</Label>
                  <select
                    id="educational-level-select"
                    value={educationalLevel}
                    onChange={(e) => setEducationalLevel(e.target.value as any)}
                    className={inputClass}
                  >
                    <option value="middle-school">{t('settings_level_middle_school')}</option>
                    <option value="high-school">{t('settings_level_high_school')}</option>
                    <option value="university">{t('settings_level_university')}</option>
                    <option value="professional">{t('settings_level_professional')}</option>
                  </select>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('settings_education_level_desc')}
                  </p>
                </div>

                {/* Country Selection (Optional) */}
                <div>
                  <Label htmlFor="country-select">{t('settings_country')}</Label>
                  <select
                    id="country-select"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{t('settings_not_selected')}</option>
                    <option value="NL">{t('settings_country_nl')}</option>
                    <option value="BE">{t('settings_country_be')}</option>
                    <option value="DE">{t('settings_country_de')}</option>
                    <option value="FR">{t('settings_country_fr')}</option>
                    <option value="ES">{t('settings_country_es')}</option>
                    <option value="IT">{t('settings_country_it')}</option>
                    <option value="PT">{t('settings_country_pt')}</option>
                    <option value="GB">{t('settings_country_gb')}</option>
                    <option value="US">{t('settings_country_us')}</option>
                    <option value="CA">{t('settings_country_ca')}</option>
                    <option value="AU">{t('settings_country_au')}</option>
                    <option value="IN">{t('settings_country_in')}</option>
                    <option value="CN">{t('settings_country_cn')}</option>
                    <option value="JP">{t('settings_country_jp')}</option>
                    <option value="KR">{t('settings_country_kr')}</option>
                    <option value="BR">{t('settings_country_br')}</option>
                    <option value="RU">{t('settings_country_ru')}</option>
                    <option value="UA">{t('settings_country_ua')}</option>
                    <option value="TR">{t('settings_country_tr')}</option>
                    <option value="SA">{t('settings_country_sa')}</option>
                    <option value="AE">{t('settings_country_ae')}</option>
                    <option value="EG">{t('settings_country_eg')}</option>
                    <option value="ZA">{t('settings_country_za')}</option>
                    <option value="ID">{t('settings_country_id')}</option>
                    <option value="VN">{t('settings_country_vn')}</option>
                    <option value="TH">{t('settings_country_th')}</option>
                    <option value="PL">{t('settings_country_pl')}</option>
                  </select>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('settings_country_desc')}
                  </p>
                </div>

                <Button
                  onClick={handlePreferencesSave}
                  disabled={preferencesSaving}
                  className="w-full"
                >
                  {preferencesSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t('settings_saving')}
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      {t('settings_save_preferences')}
                    </>
                  )}
                </Button>
              </div>
            </Panel>
          )}

          {activeSection === 'accessibility' && (
            <Panel title={t('settings_accessibility')}>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  {t('settings_accessibility_desc')}
                </p>
                <div className="pt-4">
                  <Link href="/accessibility">
                    <Button className="w-full">
                      {t('settings_go_to_accessibility')}
                      <Accessibility className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </Panel>
          )}

          {/* Save Button */}
          {activeSection !== 'statistics' && (
            <div className="flex items-center justify-between mt-6">
              {saveMessage && (
                <div
                  className={`flex items-center gap-2 text-sm ${
                    saveMessage.type === 'success' ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {saveMessage.type === 'success' ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <X className="h-4 w-4" />
                  )}
                  {saveMessage.text}
                </div>
              )}
              <Button onClick={handleSave} disabled={loading} className="ml-auto">
                <Save className="mr-2 h-4 w-4" />
                {loading ? t('settings_saving') : t('settings_save')}
              </Button>
            </div>
          )}
        </main>
      </div>

      {/* Password Change Dialog */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('settings_change_password')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="new-password">{t('settings_new_password')}</Label>
              <Input
                id="new-password"
                type="password"
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                placeholder={t('settings_min_6_chars')}
              />
            </div>
            <div>
              <Label htmlFor="confirm-password">{t('settings_confirm_password')}</Label>
              <Input
                id="confirm-password"
                type="password"
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })
                }
                placeholder={t('settings_type_again')}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPasswordDialog(false)}>
              {t('cancel')}
            </Button>
            <Button onClick={handlePasswordChange} disabled={loading}>
              {loading ? t('settings_changing') : t('settings_change')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
