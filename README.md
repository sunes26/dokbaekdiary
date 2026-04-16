# SogonSogon (소곤소곤)

3분의 음성 대화로 AI가 감정 일기를 써주는 앱

## 핵심 컨셉

음성으로 하루를 이야기하면, AI가 감정을 분석하고 일기를 작성해줍니다.

## 기술 스택

| 영역 | 기술 |
|------|------|
| 프레임워크 | Expo SDK 54 + React Native |
| 네비게이션 | React Navigation (Bottom Tabs + Native Stack) |
| 음성 녹음 | expo-audio |
| STT | OpenAI Whisper API |
| 일기 생성 / 감정 추출 | OpenAI GPT (Firebase Function 프록시) |
| 로컬 DB | expo-sqlite |
| 클라우드 DB | Cloud Firestore (양방향 동기화) |
| 인증 | Firebase Auth (이메일 + Google OAuth) |
| 파일 저장소 | Firebase Storage (오디오 백업) |
| 설정 저장 | AsyncStorage |
| 알림 | expo-notifications |
| 결제 | RevenueCat (react-native-purchases) |
| 광고 | Google AdMob (react-native-google-mobile-ads) |
| 빌드 | EAS Build (Development + EAS Update) |

## 프로젝트 구조

```
src/
  constants/
    theme.ts          # 색상 팔레트 (warm peach)
    emotions.ts       # 6가지 감정 정의 (기쁨/평온/피로/불안/슬픔/분노)
    questions.ts      # 슬롯별 질문 풀 + getQuestionsForDate()
  types/
    index.ts          # Diary 인터페이스, 네비게이션 타입
  services/
    firebase.ts       # Firebase 초기화 (Auth, Firestore, Storage)
    authService.ts    # 이메일/Google 로그인, 로그아웃
    diaryDatabase.ts  # SQLite CRUD + 기간별 조회 + getMonthlyDiaryCount()
    firestoreSync.ts  # Firestore 양방향 동기화
    restoreService.ts # 새 기기 로그인 시 데이터 복원
    audioStorageService.ts  # Firebase Storage 오디오 업로드/다운로드
    audioSyncManager.ts     # 오디오 업로드 재시도 + 6개월 정리
    whisperService.ts # OpenAI Whisper STT
    aiService.ts      # AI 일기 생성 + 감정 추출 (Free: gpt-4o-mini / Premium: gpt-4o)
    notificationService.ts # 일일 알림
    purchaseService.ts     # RevenueCat 구독 관리 (구매/복원/상태 확인)
    adService.ts           # AdMob 전면 광고 관리 (3회 저장마다 1회 노출)
  navigation/
    AppNavigator.tsx  # 탭 + 스택 네비게이션
  contexts/
    PremiumContext.tsx     # 프리미엄 상태 Context + usePremium() 훅
  screens/
    HomeScreen.tsx        # 홈 (인사이트 그리드 + 최근 일기)
    CalendarScreen.tsx    # 감정 캘린더
    InsightsScreen.tsx    # 통계
    SettingsScreen.tsx    # 프로필/설정 + 프리미엄 카드
    LoginScreen.tsx       # 이메일/Google 로그인
    RecordScreen.tsx      # AI 질문 + 음성 녹음 (무제한)
    ConvertingScreen.tsx  # AI 일기 생성 로딩 (AI 모델 분기)
    DiaryEditScreen.tsx   # 일기 확인/편집
    DiaryDetailScreen.tsx # 일기 상세 보기
    DiaryCompleteScreen.tsx    # 일기 완료 축하 (Free: 전면 광고)
    SubscriptionScreen.tsx     # 프리미엄 구독 화면 (플랜 선택/구매/복원)
    AudioReflectionScreen.tsx  # 그날의 목소리 (프리미엄/광고)
    EmotionTrendScreen.tsx     # 감정 흐름 상세 (무료)
    MoodAnalysisScreen.tsx     # 오늘의 감정 (심화 섹션: 프리미엄/광고)
    EmotionGuideScreen.tsx     # 내 감정 이해하기 (프리미엄 전용)
    WeeklyReportScreen.tsx     # 주간 리포트 (프리미엄 전용)
    ReportHistoryScreen.tsx    # 리포트 히스토리 (프리미엄 전용)
  utils/
    date.ts               # 날짜 포맷 유틸 (한국어 날짜, ISO 변환)
  components/
    DiaryCard.tsx         # 일기 카드
    EmotionTag.tsx        # 감정 태그 뱃지
    WaveformAnimation.tsx # 녹음 파형 애니메이션
    EmotionCalendar.tsx   # 감정 캘린더 컴포넌트
    LoadErrorView.tsx     # 데이터 로딩 에러 공통 UI
    PremiumLock.tsx       # 프리미엄 잠금 오버레이 (전체 화면 / 섹션)
assets/
  emotions/           # 감정별 아이콘 (joy, calm, tired, anxiety, sadness, anger)
```

## 화면 흐름

```
홈 (MainTabs)
  ├─ 오늘 하루 기록하기 → Record → Converting → DiaryEdit
  ├─ 오늘의 인사이트
  │   ├─ 감정 흐름      → EmotionTrendScreen
  │   ├─ 그날의 목소리   → AudioReflectionScreen
  │   ├─ 오늘의 감정     → MoodAnalysisScreen
  │   └─ 내 감정 이해하기 → EmotionGuideScreen
  ├─ 최근 일기 카드     → DiaryDetailScreen
  └─ 새 기록 추가       → RecordScreen
```

## 오늘의 인사이트 상세

### 감정 흐름 (EmotionTrendScreen)
- 기간 토글 (7일 / 30일 / 전체)
- 규칙 기반 AI 분석 코멘트
- 감정 흐름 타임라인 (최근 7개 도트 + 연결선)
- 감정 분포 (Stacked bar + 범례)
- 요일별 감정 바 차트

### 오늘의 감정 (MoodAnalysisScreen)
- 오늘 가장 짙었던 감정 + 강도 게이지 (1~5)
- 감정 밸런스 (긍정/중립/부정 비율 + 균형점수)
- 주요 감정 조합 분석
- 일기 텍스트 키워드 추출
- 최근 7일 감정 강도 차트

### 내 감정 이해하기 (EmotionGuideScreen)
- 나의 감정 프로필 (Top 3 감정 + 성격 요약)
- 오늘의 성찰 질문 (매일 다른 질문)
- 최근 감정 패턴 인사이트 (요일별/강도별 분석)
- 지금 필요한 작은 행동 (감정별 맞춤 활동 추천)
- 소곤소곤 감정 사전 (감정 의미, 신체 반응, 대처 팁)

## 디자인 시스템

- **배경**: #F2EDE7 (warm beige), #FCFBF9 (main)
- **액센트**: #E5C0A6 (peach), #C49A80 (peach dark)
- **감정 색상**: 기쁨(#FDF3DB), 평온(#E7F0E6), 피로(#E4EBEF), 불안(#FAEDDF), 슬픔(#EFEAF4), 분노(#FCEAE8)
- **라운딩**: 24~32px, 소프트 그림자

## 데이터 모델

```typescript
interface Diary {
  id: number;
  date: string;          // YYYY-MM-DD
  text: string;
  emotions: EmotionKey[];
  primaryEmotion: EmotionKey;
  intensity: number;     // 1-5
  audioUri: string | null;
  audioUris: string[];
  questions: string[];   // 해당 일기 작성 시 사용된 질문 목록
  createdAt: string;
}
```

## 실행 방법

```bash
cd sogonsogon-app
npm install

# 개발 서버 (EAS Dev Build 필요)
npx expo start --dev-client

# EAS 빌드 (Android APK)
eas build --profile development --platform android

# JS 코드 변경 시 빌드 없이 업데이트
eas update --branch development --message "변경 내용"
```

## 환경 변수 (.env)

```
FUNCTIONS_BASE_URL=     # Firebase Functions 프록시 URL
FIREBASE_API_KEY=       # Firebase 프로젝트
FIREBASE_AUTH_DOMAIN=
FIREBASE_PROJECT_ID=
FIREBASE_STORAGE_BUCKET=
FIREBASE_MESSAGING_SENDER_ID=
FIREBASE_APP_ID=
GOOGLE_WEB_CLIENT_ID=   # Google OAuth
GOOGLE_ANDROID_CLIENT_ID=
REVENUECAT_API_KEY=     # RevenueCat 구독 관리
ADMOB_APP_ID=           # Google AdMob 앱 ID
ADMOB_INTERSTITIAL_ID=  # AdMob 전면 광고 단위 ID
```

## Free vs Premium

| 기능 | Free | Free + 광고 1회 | Premium |
|------|------|----------------|---------|
| 일기 작성 | 무제한 | — | 무제한 |
| 기본 감정 태그 | O | — | O |
| 감정 캘린더 | O | — | O |
| 감정 흐름 (전체 기간) | O | — | O |
| 인사이트 통계 | O | — | O |
| AI 모델 | GPT-4o mini | — | GPT-4o |
| 주간 리포트 | — | 보상형 광고 1회 | 무제한 |
| 리포트 히스토리 | — | 보상형 광고 1회 | 무제한 |
| 그날의 목소리 | — | 보상형 광고 1회 | 무제한 |
| 오늘의 감정 심화 | — | 보상형 광고 1회 | 무제한 |
| 내 감정 이해하기 | — | 보상형 광고 1회 | 무제한 |
| 전면 광고 (일기 생성 후) | 표시 | — | 완전 제거 |

### 구독 가격
- 월간: 8,900원/월
- 연간: 99,000원/년 (월 8,250원)

## 동기화 아키텍처

```
[앱] → [Firebase Cloud Function] → [OpenAI API]  (AI 일기 생성/STT/TTS)
[SQLite] ←→ [Firestore]     (일기/리포트 메타데이터)
[로컬 파일] ←→ [Firebase Storage]  (오디오 파일)

저장: SQLite 먼저 → Firestore/Storage 백그라운드 업로드
복원: Firestore → SQLite + Storage → 로컬 파일 (새 기기 로그인 시)
정리: 6개월 이상 된 오디오 Storage에서 자동 삭제
```

## EAS Build 환경변수 설정

`.env` 파일은 `.gitignore`에 포함되어 있어 EAS Build 서버에 전달되지 않는다.
이를 해결하기 위해 `eas.json`의 `preview` 프로필에 `env` 블록을 추가하여 환경변수를 직접 전달한다.

> **보안:** OpenAI API Key는 클라이언트에 포함되지 않고 Firebase Cloud Function 프록시를 통해 서버사이드에서만 사용된다. `functions/.env`에 보관한다.

## 버그 수정 이력

### 2026-03-14: 네이티브 크래시 및 주요 버그 수정

**1. 앱 실행 직후 네이티브 크래시**
- **원인:** `.env`가 EAS Build에 포함되지 않아 AdMob App ID가 잘못된 플레이스홀더(`ca-app-pub-xxx~yyy`)로 설정됨. Google Mobile Ads SDK가 유효하지 않은 ID로 초기화 시 즉시 크래시.
- **수정:**
  - `eas.json` preview 프로필에 `env` 블록 추가 (모든 환경변수 포함)
  - `app.config.js` AdMob fallback 값을 실제 App ID로 변경
  - `purchaseService.ts`에 `isConfigured` 플래그 추가, `PremiumContext.tsx`에서 RevenueCat 미초기화 상태에서의 리스너 호출 방지
  - `LoginScreen.tsx`의 `GoogleSignin.configure()`를 모듈 레벨에서 `useEffect`로 이동

**2. Google 로그인 `developer_error`**
- **원인:** Firebase Console에 EAS 빌드 키스토어의 SHA-1 지문이 미등록. `google-services.json`의 `oauth_client`가 비어있었음. `GOOGLE_ANDROID_CLIENT_ID`도 다른 프로젝트의 값을 사용 중이었음.
- **수정:**
  - Firebase Console에 SHA-1 지문(`4F:79:F4:49:BB:87:22:D0:C6:FA:6A:4E:93:AE:E0:76:A0:B5:EE:24`) 등록
  - `google-services.json` 재다운로드 (oauth_client 포함)
  - `.env` 및 `eas.json`의 `GOOGLE_ANDROID_CLIENT_ID`를 올바른 Firebase 프로젝트 값으로 수정

**3. 기록하기 → 뒤로가기 시 회색 화면**
- **원인:** `presentation: 'fullScreenModal'`이 Android에서 모달 전환 시 회색 오버레이를 남기는 react-native-screens 이슈.
- **수정:** Record, Converting, DiaryEdit, DiaryComplete 화면의 `presentation: 'fullScreenModal'`을 `animation: 'slide_from_bottom'`으로 변경 (모달 느낌 유지 + 회색 화면 해결)

**4. 앱 아이콘 교체**
- 모든 아이콘 파일을 새 디자인으로 교체
- Android adaptive icon 전경에 25% 패딩 추가 (홈화면에서 확대되어 보이는 문제 해결)
- `app.config.js`에서 `backgroundImage` 제거, `backgroundColor`만 사용
- 로그인 화면의 달 이모지(🌙)를 앱 아이콘 이미지로 교체
