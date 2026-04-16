# SogonSogon 로드맵

## 완료된 기능

### v0.1 - 핵심 흐름
- [x] 온보딩 플로우 (이름 입력, 알림 설정)
- [x] 홈 화면 (히어로 카드, 인사이트 그리드, 연속 기록 스트릭, 최근 일기)
- [x] AI 질문 기반 음성 녹음 (5단계 질문)
- [x] AI 일기 생성 (Whisper STT + Claude API)
- [x] 일기 확인/편집 화면
- [x] 일기 상세 보기
- [x] 감정 캘린더 (월별 감정 도트 표시)
- [x] 프로필/설정 화면
- [x] 일일 알림 (expo-notifications)
- [x] SQLite 로컬 저장

### v0.2 - 인사이트 확장
- [x] 오디오 회고 화면 (과거 녹음 재생 + AI 회고 요약)
- [x] **감정 트렌드 상세** (EmotionTrendScreen)
  - 기간 토글 (7일/30일/전체)
  - 규칙 기반 AI 분석 코멘트 (API 비용 없음)
  - 감정 흐름 타임라인 (최근 7개 감정 도트)
  - 감정 분포 Stacked bar + 범례
  - 요일별 감정 바 차트
- [x] **무드 분석** (MoodAnalysisScreen)
  - 오늘의 주요 감정 + 강도 게이지 (1~5)
  - 감정 밸런스 지표 (긍정/중립/부정 비율 + 균형점수)
  - 주요 감정 조합 분석
  - 일기 텍스트 키워드 추출 (빈도 기반)
  - 최근 7일 감정 강도 차트
- [x] **내 감정 이해하기** (EmotionGuideScreen)
  - 나의 감정 프로필 (Top 3 감정 + 데이터 기반 성격 요약)
  - 오늘의 성찰 질문 (7개 질문 풀, 매일 다른 질문)
  - 최근 감정 패턴 인사이트 (요일별 분석, 강도 트렌드)
  - 지금 필요한 작은 행동 (6가지 감정별 맞춤 활동 추천)
  - 소곤소곤 감정 사전 (6가지 감정 해설, 신체 반응, 대처 팁)
- [x] 홈 인사이트 그리드 4개 카드 모두 네비게이션 연결 완료
- [x] `getDiariesInRange()` DB 유틸 함수 추가

### v0.2.1 - 질문 다양화
- [x] **질문 세트 풀** — 매일 다른 질문 조합 (API 비용 $0)
  - 슬롯별 4개 변형 질문 (5슬롯 × 4변형 = 20개 질문)
  - 날짜 기반 결정론적 선택 (`getQuestionsForDate()`)
  - DB에 질문 저장 (`questions TEXT` 컬럼, JSON)
  - 과거 일기 질문 복원 (오디오 회고에서 표시)
  - 기존 일기 호환 (questions=NULL → 날짜 기반 fallback)
- [x] Q3(감정 심화) 질문을 Q2 답변에 의존하지 않는 독립적 질문으로 수정

### v0.3 - 주간 감정 리포트
- [x] **WeeklyReportScreen** — GPT-4o 주간 분석 리포트 UI (5개 섹션)
  - ① 이번 주 감정 요약 (7일 감정 흐름 이모지/아이콘)
  - ② AI 분석 코멘트 (GPT-4o 생성, 2~3문장)
  - ③ 이번 주 하이라이트 (가장 좋았던/힘들었던 순간 일기 발췌)
  - ④ 다음 주를 위한 AI 한마디 (패턴 기반 조언)
  - ⑤ 이번 주 숫자 (작성 일수, 주요 감정, 연속 기록)
- [x] **ReportHistoryScreen** — 과거 주차별 리포트 목록 조회
- [x] **weeklyReportService.ts** — 오케스트레이션 (일기 조회 → 통계 계산 → GPT-4o → SQLite 캐싱)
- [x] **aiService.ts** — `generateWeeklyReport()` GPT-4o 호출 함수 추가
- [x] **diaryDatabase.ts** — `weekly_reports` 테이블 + CRUD 함수 추가
- [x] **InsightsScreen** — 최상단 리포트 카드 + "지난 리포트 보기" 링크
- [x] **HomeScreen** — 월~화 배너 (dismiss 가능, AsyncStorage 관리)
- [x] **notificationService.ts** — 매주 월요일 9시 푸시 알림 + ID 기반 취소 리팩토링
- [x] **App.tsx / SettingsScreen** — 주간 알림 스케줄링 연결

## 예정된 기능

### v0.3.1 - UX 개선
- [x] **캘린더 → 일기 상세 이동** — 캘린더에서 날짜 탭 → 미리보기 카드 탭 → DiaryDetail 화면 이동
- [x] **스플래시 화면** — expo-splash-screen 연동, 앱 초기화 완료까지 네이티브 스플래시 유지

### v0.4 - 통계 · 탐색 · UX 강화
- [x] **일기 삭제 확인 모달** — 커스텀 Modal UI (아이콘 + 경고 메시지 + 취소/삭제 버튼)
- [x] **일기 검색 기능** — DiarySearchScreen (텍스트 검색 + 키워드 하이라이트 + 결과 카드)
- [x] **차트 시각화** (react-native-svg)
  - 감정 트렌드: SVG 도넛 차트 (감정 분포) + SVG 바 차트 (요일별 감정)
  - 무드 분석: SVG 도넛 차트 (감정 밸런스) + SVG 라인/에어리어 차트 (감정 강도)
- [x] **감정 필터링** — 캘린더 화면에 감정별 필터 칩 (전체 + 6감정 아이콘), 필터 적용 시 캘린더/통계 연동

### v0.4.1 - 사용자 경험 개선
- [x] **일기 작성 완료 축하 화면** — DiaryCompleteScreen (감정 아이콘 + 스트릭 + 격려 문구)
- [x] **홈 시간대별 인사말** — 아침/오후/저녁/밤 시간대에 맞는 인사말 + 서브타이틀
- [x] **일기 목록 화면** — DiaryListScreen (전체 일기 FlatList, DiaryCard 재사용, 총 개수 표시)
  - 캘린더 화면 목록 아이콘 버튼으로 진입
  - 홈 "최근 일기" 옆 "전체 보기" 링크로 진입

### v0.4.2 - 코드 품질 & 프로덕션 준비
- [x] **프로덕션 TODO 해결**
  - 주간 리포트 배너 요일 체크 활성화 (월~화요일만 표시)
  - `weeklyReportService` 날짜 기준을 `getCurrentMondayDate()` → `getLastMondayDate()`로 수정
- [x] **오디오 파일 정리** — 일기 삭제 시 연관 오디오 파일도 파일시스템에서 삭제 (리소스 누수 방지)
- [x] **설정 화면 미구현 UI 제거** — "내 파일 및 리포트" 섹션 + 프리미엄 업그레이드 카드 제거 (기능 미구현 상태의 UX 노출 방지)
- [x] **에러 핸들링 보강** — `LoadErrorView` 공통 컴포넌트 신규 생성
  - DiaryListScreen, EmotionTrendScreen, EmotionGuideScreen, MoodAnalysisScreen, ReportHistoryScreen에 적용
  - HomeScreen은 부분 실패 허용 (`console.warn`)
- [x] **날짜 포맷 유틸 추출** — `src/utils/date.ts` 신규 생성 (4개 함수)
  - 9개 파일의 중복 날짜 포맷 코드를 공통 유틸로 교체
  - `formatKoreanDate`, `formatKoreanDateFromObj`, `toISODateString`, `formatKoreanShortDate`

### v0.5 - Firebase 연동
- [x] **Firebase JS SDK** — Expo Go 호환 웹 SDK 사용
- [x] **Cloud Firestore 동기화** — 일기/주간리포트 저장/수정/삭제 시 백그라운드 자동 동기화
- [x] **오프라인 퍼스트** — Firebase 실패해도 SQLite로 정상 동작
- [x] **초기 동기화** — 로그인 시 기존 로컬 데이터 Firestore 일괄 업로드

### v0.6 - 인증 + Google OAuth
- [x] **LoginScreen** — 로그인/회원가입 화면 (이메일 + Google 로그인)
  - 로그인/회원가입 모드 전환 토글
  - 회원가입: 이름 + 이메일 + 비밀번호
  - 비밀번호 표시/숨기기 토글
  - Firebase 에러 코드별 한국어 메시지
- [x] **authService.ts** — 이메일 로그인/회원가입/로그아웃 + Google OAuth
- [x] **firestoreSync.ts** — 회원가입 시 `users/{uid}` 유저 프로필 문서 생성 + 로그인 시 복원
- [x] **App.tsx** — 앱 진입 흐름 변경 (로그인 → 온보딩 → 메인 앱)
- [x] **SettingsScreen** — 계정 이메일 표시 + 로그아웃 버튼 추가
- [x] **Google 네이티브 로그인** — @react-native-google-signin/google-signin (EAS Dev Build 필요)
- [x] Facebook 로그인 제거 (불필요)

### v0.7 - EAS Build + expo-audio 마이그레이션
- [x] **EAS Dev Build** — Expo Go → EAS Development Build 전환 (네이티브 모듈 지원)
- [x] **expo-audio 마이그레이션** — expo-av (SDK 54 deprecated) → expo-audio
  - RecordScreen: useAudioRecorder + useAudioRecorderState 훅 사용
  - AudioReflectionScreen: createAudioPlayer 수동 라이프사이클 관리
- [x] **EAS Update 설정** — JS 코드 변경 시 빌드 없이 OTA 업데이트

### v0.8 - 양방향 동기화 + 오디오 클라우드 백업
- [x] **양방향 Firestore ↔ SQLite 동기화**
  - restoreService.ts: 새 기기 로그인 시 Firestore → SQLite 복원 (date/weekStartDate 기준 중복 방지)
  - App.tsx: 로그인 시 복원 → 로컬 데이터 일괄 업로드 순서 보장
  - 복원 중 로딩 화면 표시
- [x] **Firebase Storage 오디오 백업**
  - audioStorageService.ts: 업로드/다운로드/삭제 (users/{uid}/audio/{diaryId}/)
  - 일기 저장 시 백그라운드 오디오 업로드 + Firestore에 다운로드 URL 저장
  - 새 기기 복원 시 오디오 파일 자동 다운로드
  - audioSyncManager.ts: 앱 시작 시 실패한 업로드 재시도
  - 6개월 이상 된 오디오 Storage 자동 정리 (비용 절감)
- [x] **Firebase 보안 규칙** — 유저별 데이터 격리 (Firestore + Storage)

### v0.9 - 프리미엄 구독 + 광고
- [x] **Free/Premium 구독 모델** — RevenueCat + Google AdMob
- [x] **purchaseService.ts** — RevenueCat SDK 래퍼 (초기화, 구독 구매, 복원, 상태 확인)
- [x] **PremiumContext.tsx** — `usePremium()` 훅 (isPremium, canWriteDiary, monthlyDiaryCount, purchase, restore)
- [x] **PremiumLock.tsx** — 공통 잠금 컴포넌트 (전체 화면 모드 / 섹션 오버레이 모드)
- [x] **SubscriptionScreen** — 전체 리디자인 (혜택 리스트, 월간/연간 플랜 선택, 구매/복원 버튼)
- [x] **AI 모델 분기** — Free: gpt-4o-mini / Premium: gpt-4o (aiService.ts)
- [x] **월 10회 작성 제한** — getMonthlyDiaryCount() + RecordScreen 진입 차단
- [x] **화면별 프리미엄 게이트 적용**
  - AudioReflectionScreen: 전체 잠금
  - EmotionGuideScreen: 전체 잠금
  - WeeklyReportScreen: 전체 잠금
  - ReportHistoryScreen: 전체 잠금
  - EmotionTrendScreen: 30일/전체 탭 잠금
  - MoodAnalysisScreen: 심화 3섹션 (조합/키워드/강도) 잠금
  - HomeScreen: 잠금 카드에 아이콘 표시
  - InsightsScreen: 주간 리포트/히스토리 잠금
- [x] **SettingsScreen** — 프리미엄 업그레이드 배너 (Free) / 이용 중 뱃지 (Premium)
- [x] **adService.ts** — AdMob 전면 광고 (3회 저장마다 1회, DEV에서 TestIds)
- [x] **DiaryCompleteScreen** — Free 유저 전면 광고 노출
- [x] **App.tsx** — PremiumProvider 래핑, initPurchases + preloadInterstitial 호출

#### 수동 설정 필요 (미완료)
- [ ] Google Play Console에 앱 등록 + 구독 상품 생성 (sogon_premium_monthly, sogon_premium_yearly)
- [ ] Google Cloud 서비스 계정 생성 + Play Console 권한 부여
- [ ] RevenueCat 대시보드 설정 (프로젝트, Entitlement, Offering, API 키)
- [ ] Google AdMob 앱/광고 단위 생성
- [ ] .env에 실제 키 입력 (REVENUECAT_API_KEY, ADMOB_APP_ID, ADMOB_INTERSTITIAL_ID)
- [ ] EAS Build (네이티브 모듈 포함) + 실기기 테스트

### v1.0 - 고급 기능 (예정)
- [ ] Claude API 기반 실시간 AI 코멘트 (규칙 기반 → API 전환 옵션)
- [ ] 과거의 나 보기 (1개월/3개월 전 일기 AI 비교)
- [ ] PDF 내보내기 (Free: 건당 2,900원 / Premium: 무제한)
- [ ] 월간/연간 감정 리포트 생성
- [ ] 데이터 내보내기 (JSON/CSV)
- [ ] 위젯 (오늘의 감정 요약)

## 기술 부채
- [x] ~~감정 트렌드 타임라인 연결선 레이아웃 개선~~ (SVG 도넛 차트 + 바 차트로 교체 완료)
- [x] ~~무드 분석 도넛 차트를 실제 원형 그래프로 교체~~ (SVG 도넛 차트로 교체 완료)
- [x] ~~날짜 포맷 코드 중복~~ (`src/utils/date.ts`로 통합 완료)
- [x] ~~빈 catch 블록 (에러 무시)~~ (LoadErrorView 적용 완료)
- [x] ~~일기 삭제 시 오디오 파일 미삭제~~ (deleteDiary에서 파일시스템 정리 추가)
- [x] ~~설정 화면 미구현 UI 노출~~ (비기능 섹션 제거 완료)
- [ ] 키워드 추출 고도화 (형태소 분석 라이브러리 도입)
- [x] ~~성찰 질문 풀 확장~~ (녹음 질문 풀 구현 완료, 성찰 질문은 EmotionGuide에서 별도 관리)
- [ ] 감정 사전 전체 6개 감정 항상 표시 (현재 최근 감정 기반 2개만)
