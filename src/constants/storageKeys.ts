// AsyncStorage 키 중앙 관리 — 키 충돌 방지
export const STORAGE_KEYS = {
  // 인증 / 온보딩
  ONBOARDING_DONE: 'onboardingDone',
  USER_NAME: 'userName',

  // 알림 설정
  NOTIFICATIONS_ENABLED: 'notificationsEnabled',
  NOTIFICATION_HOUR: 'notificationHour',
  NOTIFICATION_MINUTE: 'notificationMinute',

  // 프리미엄 상태 캐시
  PREMIUM_STATUS: 'premium_status',

  // 알림 식별자
  DAILY_NOTIFICATION_ID: 'dailyNotificationId',
  WEEKLY_NOTIFICATION_ID: 'weeklyNotificationId',

  // API 호출 제한
  DAILY_CALL_LIMIT: '@api_daily_calls',

  // 홈 배너
  REPORT_BANNER_DISMISSED: (mondayStr: string) => `reportBannerDismissed_${mondayStr}`,
} as const;
