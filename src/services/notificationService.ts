import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants/storageKeys';

const DAILY_NOTIF_KEY = STORAGE_KEYS.DAILY_NOTIFICATION_ID;
const WEEKLY_NOTIF_KEY = STORAGE_KEYS.WEEKLY_NOTIFICATION_ID;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// ID 기반 선택적 취소
async function cancelNotificationById(storageKey: string): Promise<void> {
  const id = await AsyncStorage.getItem(storageKey);
  if (id) {
    await Notifications.cancelScheduledNotificationAsync(id);
    await AsyncStorage.removeItem(storageKey);
  }
}

async function saveNotificationId(storageKey: string, id: string): Promise<void> {
  await AsyncStorage.setItem(storageKey, id);
}

export async function requestNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

function buildGenericMessages(userName: string): string[] {
  const n = userName ? `, ${userName}` : '';
  const nim = userName ? `, ${userName}님` : '';
  return [
    // 따뜻한 안부
    `오늘 어땠어? 3분만 얘기해줘${n}.`,
    `오늘 수고했어${n}. 잠깐 얘기할까?`,
    `오늘 하루도 고생했어요. 마음을 들려주세요.`,
    `오늘 하루, 어떤 색이었나요?${nim}`,
    `하루 끝에 나에게 3분만 선물해봐요${nim}.`,
    // 기록의 가치
    `하루를 기록하면 내일이 더 선명해져요${nim}.`,
    `3분이면 충분해요. 오늘의 감정을 남겨볼까요?`,
    `오늘을 기록하지 않으면, 내일이면 잊혀질지도 몰라요.`,
    `작은 기록이 큰 변화를 만들어요${nim}.`,
    `기록하지 않은 하루는 없었던 하루가 되기도 해요.`,
    // 감성적 터치
    `당신의 하루가 궁금해요. 들려줄래요?`,
    `잠들기 전, 오늘 하루를 돌아봐요${nim}.`,
    `오늘의 감정, 말로 꺼내보면 마음이 가벼워져요.`,
    `조용히 나만의 시간을 가져볼까요?`,
    `말하지 않으면 사라지는 감정들이 있어요. 오늘은 어땠나요?`,
  ];
}

export async function scheduleDailyReminder(hour: number = 21, minute: number = 0, userName: string = ''): Promise<void> {
  const hasPermission = await requestNotificationPermission();
  if (!hasPermission) return;

  await cancelNotificationById(DAILY_NOTIF_KEY);

  const messages = buildGenericMessages(userName);
  const randomMessage = messages[Math.floor(Math.random() * messages.length)];

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '독백일기',
      body: randomMessage,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });

  await saveNotificationId(DAILY_NOTIF_KEY, id);
}

export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await AsyncStorage.removeItem(DAILY_NOTIF_KEY);
  await AsyncStorage.removeItem(WEEKLY_NOTIF_KEY);
}

const EMOTION_MESSAGES: Record<string, string[]> = {
  '기쁨': [
    '어제 좋은 하루였네! 오늘도 기쁜 일이 있었을까?',
    '어제의 기쁨을 이어가고 있나요? 오늘 이야기도 들려주세요.',
    '기쁜 하루 뒤에 오는 오늘은 어떤가요?',
    '행복한 순간은 기록할수록 오래 남아요. 오늘도 좋은 일 있었나요?',
    '어제 환하게 웃었죠? 오늘의 미소도 기록해봐요.',
  ],
  '평온': [
    '어제처럼 평온한 하루였나요? 오늘도 기록해봐요.',
    '고요한 하루를 보내고 있나요? 잠깐 이야기 나눠요.',
    '잔잔한 하루도 소중해요. 오늘은 어떤 하루였나요?',
    '평온함 속에서도 작은 변화가 있었을 거예요. 들려줄래요?',
    '어제의 여유가 오늘도 이어지고 있길 바라요.',
  ],
  '피로': [
    '어제 많이 지쳤죠. 오늘은 좀 나아졌나요?',
    '피곤했던 어제, 오늘은 어떤가요? 3분만 들려주세요.',
    '무리하지 않아도 괜찮아요. 오늘 컨디션은 어때요?',
    '지친 하루 뒤에 찾아온 오늘, 조금은 쉬었나요?',
    '몸도 마음도 쉬어가는 것도 기록이에요. 오늘은 어땠나요?',
  ],
  '불안': [
    '어제 마음이 불안했죠. 오늘은 좀 괜찮아졌나요?',
    '걱정이 많았던 어제, 오늘 기분은 어떤지 말해줘요.',
    '마음이 복잡할 때, 말로 꺼내면 조금 정리돼요.',
    '어제의 걱정들, 오늘은 좀 가벼워졌을까요?',
    '불안한 마음도 기록하면 힘이 줄어들어요. 오늘은 어때요?',
  ],
  '슬픔': [
    '어제 마음이 힘들었죠. 오늘은 어떤가요?',
    '슬펐던 어제를 지나, 오늘의 이야기를 들려주세요.',
    '울고 싶은 날도 있는 거예요. 오늘은 좀 나아졌나요?',
    '어제의 눈물이 오늘의 힘이 되었길 바라요.',
    '힘든 감정도 기록하면 조금씩 가벼워져요. 오늘은 어땠나요?',
  ],
  '분노': [
    '어제 속상한 일이 있었죠. 오늘은 좀 풀렸나요?',
    '화났던 어제, 오늘은 기분이 나아졌기를. 이야기해줘요.',
    '답답했던 마음, 오늘은 조금 풀렸을까요?',
    '어제의 감정을 꾹 참고 있진 않나요? 말해주면 나아질 거예요.',
    '화가 났던 이유, 오늘 돌아보면 다르게 보일 수도 있어요.',
  ],
};

export async function scheduleEmotionAwareReminder(
  hour: number = 21,
  minute: number = 0,
  userName: string = '',
  recentEmotion?: string,
): Promise<void> {
  const hasPermission = await requestNotificationPermission();
  if (!hasPermission) return;

  await cancelNotificationById(DAILY_NOTIF_KEY);

  let message: string;

  if (recentEmotion && EMOTION_MESSAGES[recentEmotion]) {
    const msgs = EMOTION_MESSAGES[recentEmotion];
    message = msgs[Math.floor(Math.random() * msgs.length)];
    if (userName) {
      message = `${userName}님, ${message}`;
    }
  } else {
    const genericMessages = buildGenericMessages(userName);
    message = genericMessages[Math.floor(Math.random() * genericMessages.length)];
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '독백일기',
      body: message,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });

  await saveNotificationId(DAILY_NOTIF_KEY, id);
}

// ─── 주간 리포트 알림 ───

export async function scheduleWeeklyReportReminder(): Promise<void> {
  const hasPermission = await requestNotificationPermission();
  if (!hasPermission) return;

  await cancelNotificationById(WEEKLY_NOTIF_KEY);

  const weeklyMessages = [
    '지난 주 감정 리포트가 준비됐어요! 확인해보세요.',
    '한 주의 감정 흐름을 한눈에 살펴볼까요?',
    '지난 주, 나는 어떤 감정을 가장 많이 느꼈을까요?',
    '주간 리포트가 도착했어요. 나를 돌아보는 시간을 가져봐요.',
    '일주일간의 감정 기록이 정리됐어요. 확인해보세요!',
  ];
  const weeklyBody = weeklyMessages[Math.floor(Math.random() * weeklyMessages.length)];

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '독백일기',
      body: weeklyBody,
      data: { screen: 'WeeklyReport' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: 2, // Monday (expo-notifications: 1=Sun, 2=Mon, ...)
      hour: 9,
      minute: 0,
    },
  });

  await saveNotificationId(WEEKLY_NOTIF_KEY, id);
}
