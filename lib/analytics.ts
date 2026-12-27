// Optional usage analytics is disabled for the free launch. Keep the hook
// interface so learning interactions continue to work without sending events.
export type AnalyticsEventType =
  | 'page_view' | 'session_start' | 'session_end' | 'flashcard_flip'
  | 'flashcard_answer' | 'bookmark_add' | 'bookmark_remove' | 'mode_switch'
  | 'language_change' | 'theme_change';

export interface AnalyticsEvent {
  userId: string;
  userName?: string;
  userEmail?: string;
  sessionId: string;
  eventType: AnalyticsEventType;
  timestamp: number;
  data?: Record<string, unknown>;
}

const track = (_eventType: AnalyticsEventType, _data?: Record<string, unknown>) => {};
export function useAnalytics() {
  return { track, trackPageTime: () => {}, userId: '', sessionId: '' };
}
export const analytics = {
  getUserId: () => '',
  getSessionId: () => '',
  trackEvent: async (_event: AnalyticsEvent) => {},
};
