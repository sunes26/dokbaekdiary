# 프리미엄 기능 구현 계획서

## 1. Free vs Premium 기능 비교

| 기능 | Free | Premium |
|------|------|---------|
| 일기 작성 횟수 | 월 10회 | 무제한 |
| 일기 조회 | 전체 기간 | 전체 기간 |
| AI 모델 | GPT-4o mini | GPT-4o |
| 광고 | 일기 저장 후 전면 광고 (2~3회 저장마다 1회) | 완전 제거 |
| 오디오 회고 | ❌ 잠금 | ✅ |
| 감정 트렌드 | 7일만 | 30일 / 전체 기간 |
| 무드 분석 | 기본 (주요 감정 + 밸런스) | 심화 (조합 + 키워드 + 강도 차트) |
| 감정 가이드 | ❌ 잠금 | ✅ |
| 주간 AI 리포트 | ❌ 잠금 | ✅ |
| 과거의 나 보기 | ❌ 잠금 | ✅ (추후 구현) |
| PDF 내보내기 | 건당 2,900원 (인앱 일회성 결제) | 무제한 무료 (추후 구현) |

## 2. 구독 가격

| 플랜 | 가격 | 월 환산 |
|------|------|---------|
| 월간 구독 | 8,900원/월 | 8,900원 |
| 연간 구독 | 99,000원/년 | 8,250원 (~7% 할인) |

## 3. 기술 스택

- **결제**: RevenueCat (`react-native-purchases`)
  - Google Play Billing 래핑, 영수증 검증, 구독 상태 추적 자동화
  - 월 $2,500 이하 무료 플랜
  - 구독(월간/연간) + 일회성 소비 아이템(PDF) 모두 지원
  - iOS 출시 시 Apple IAP도 동일 코드로 대응
- **광고**: Google AdMob (`react-native-google-mobile-ads`)
  - 전면 광고(Interstitial) — DiaryCompleteScreen 진입 시 노출
  - 2~3회 일기 저장마다 1회 노출 (피로감 방지)

## 4. 구현 단계

---

### Step 1: 구독 인프라 구축

#### 1-1. RevenueCat 설정
- RevenueCat 대시보드에서 프로젝트 생성
- Google Play Console에서 구독 상품 등록:
  - `sogon_premium_monthly` — 월간 8,900원
  - `sogon_premium_yearly` — 연간 99,000원
  - `sogon_pdf_export` — PDF 내보내기 건당 2,900원 (소비 아이템, 추후)
- RevenueCat에 Google Play 연결 (서비스 계정 JSON)
- Offering 구성: `default` offering에 월간/연간 패키지 추가

#### 1-2. 신규 파일: `src/services/purchaseService.ts`
```typescript
// RevenueCat 초기화 및 구독 상태 관리
// 주요 함수:
initializePurchases()        // 앱 시작 시 RevenueCat SDK 초기화
getPremiumStatus(): boolean  // 현재 프리미엄 여부 반환
purchaseMonthly()            // 월간 구독 구매
purchaseYearly()             // 연간 구독 구매
restorePurchases()           // 구매 복원
addPremiumListener(cb)       // 구독 상태 변경 리스너
```

#### 1-3. 신규 파일: `src/contexts/PremiumContext.tsx`
```typescript
// React Context로 앱 전체에 프리미엄 상태 공급
// PremiumProvider — App.tsx에서 감싸기
// usePremium() 훅 — 어느 화면에서든 isPremium 접근
//
// 제공 값:
// - isPremium: boolean
// - isLoading: boolean
// - monthlyPrice: string (현지화된 가격 문자열)
// - yearlyPrice: string
// - purchase(plan: 'monthly' | 'yearly'): Promise<void>
// - restore(): Promise<void>
```

#### 1-4. 월간 작성 횟수 추적
- `diaryDatabase.ts`에 `getMonthlyDiaryCount()` 함수 추가
- Free 유저: 월 10회 초과 시 RecordScreen 진입 차단 → SubscriptionScreen으로 안내

---

### Step 2: 구독 화면 (SubscriptionScreen) 리디자인

현재 플레이스홀더 → 실제 결제 화면으로 교체

#### 화면 구성
```
┌─────────────────────────────┐
│  ← (뒤로가기)                │
│                              │
│  ⭐ 소곤소곤 프리미엄         │
│  당신의 감정을 더 깊이        │
│  이해해 보세요                │
│                              │
│  ┌─────────────────────────┐ │
│  │ 프리미엄 혜택             │ │
│  │ ✅ 무제한 일기 작성       │ │
│  │ ✅ GPT-4o 고급 AI 모델   │ │
│  │ ✅ 광고 완전 제거         │ │
│  │ ✅ 오디오 회고            │ │
│  │ ✅ 감정 트렌드 30일/전체  │ │
│  │ ✅ 심화 무드 분석         │ │
│  │ ✅ 감정 가이드            │ │
│  │ ✅ 주간 AI 리포트         │ │
│  │ ✅ 과거의 나 보기 (예정)  │ │
│  │ ✅ PDF 무제한 내보내기    │ │
│  └─────────────────────────┘ │
│                              │
│  플랜 선택:                   │
│  ┌───────────┐ ┌───────────┐ │
│  │ 월간       │ │ 연간 BEST │ │
│  │ 8,900원/월 │ │ 8,250원/월│ │
│  │            │ │ 99,000원/년│ │
│  └───────────┘ └───────────┘ │
│                              │
│  [ 프리미엄 시작하기 ]        │
│                              │
│  구매 복원  ·  이용약관       │
└─────────────────────────────┘
```

#### 진입점 (SubscriptionScreen으로 이동하는 곳)
1. **설정 화면** — 프로필 아래 "프리미엄 업그레이드" 배너 카드
2. **프리미엄 잠금 오버레이** — 오디오 회고/감정 가이드/주간 리포트/리포트 히스토리 화면에 PremiumLock 오버레이가 덮이고, 오버레이 내 CTA 버튼으로 이동
3. **월 작성 횟수 초과** — RecordScreen 진입 시 모달 → "프리미엄으로 무제한 작성"
4. **감정 트렌드** — 30일/전체 기간 탭 선택 시 프리미엄 유도
5. **무드 분석** — 심화 섹션에 블러 처리 + 잠금 아이콘 → 탭 시 SubscriptionScreen

---

### Step 3: 기존 화면에 프리미엄 게이트 적용

#### 3-1. 신규 컴포넌트: `src/components/PremiumLock.tsx`
```
프리미엄 기능을 잠그는 공통 오버레이 컴포넌트
- 블러 배경 + 자물쇠 아이콘 + "프리미엄 전용" 텍스트 + 업그레이드 버튼
- 섹션 단위 잠금 (무드 분석 하위 카드) / 화면 단위 잠금 (오디오 회고 전체) 모두 대응
```

#### 3-2. 화면별 적용 상세

| 화면 | 잠금 방식 | 상세 |
|------|-----------|------|
| **RecordScreen** | 진입 차단 | `getMonthlyDiaryCount()` 체크 → 10회 초과 시 모달 팝업 |
| **ConvertingScreen** | AI 모델 분기 | `isPremium ? 'gpt-4o' : 'gpt-4o-mini'` |
| **AudioReflectionScreen** | 화면 전체 잠금 | PremiumLock 오버레이 |
| **EmotionTrendScreen** | 기간 탭 제한 | Free: 7일 탭만 활성 / 30일·전체 탭에 잠금 아이콘 |
| **MoodAnalysisScreen** | 섹션 부분 잠금 | 상위 2섹션(주요 감정 + 밸런스) 공개, 하위 3섹션(조합·키워드·차트) PremiumLock |
| **EmotionGuideScreen** | 화면 전체 잠금 | PremiumLock 오버레이 |
| **WeeklyReportScreen** | 화면 전체 잠금 | PremiumLock 오버레이 |
| **ReportHistoryScreen** | 화면 전체 잠금 | PremiumLock 오버레이 |
| **HomeScreen** | 인사이트 카드 뱃지 | 잠긴 카드에 🔒 아이콘 표시, 탭 시 SubscriptionScreen |
| **InsightsScreen** | 주간 리포트 카드 잠금 | Free: "프리미엄 전용" 뱃지 + 탭 시 SubscriptionScreen |

#### 3-3. 설정 화면 변경
- 프로필 영역 아래에 프리미엄 카드 추가:
  - Free 유저: "프리미엄 업그레이드" 골드 배너 (탭 → SubscriptionScreen)
  - Premium 유저: "프리미엄 활성" 뱃지 + 구독 관리 링크

---

### Step 4: 광고 연동 (Google AdMob)

#### 4-1. 설정
- `react-native-google-mobile-ads` 설치
- `app.json`에 AdMob App ID 추가
- EAS Build 필요 (네이티브 모듈)

#### 4-2. 신규 파일: `src/services/adService.ts`
```typescript
// AdMob 전면 광고 관리
// 주요 함수:
preloadInterstitial()        // 광고 미리 로드
showInterstitialAd(): boolean // 광고 표시 (표시 여부 반환)
shouldShowAd(): boolean      // 2~3회마다 1회 판정 (AsyncStorage 카운터)
```

#### 4-3. 적용 위치
- `DiaryCompleteScreen` 진입 시:
  ```
  if (!isPremium && shouldShowAd()) {
    await showInterstitialAd();
  }
  ```
- 광고 로드 실패 시 무시 (UX 차단 없음)

---

### Step 5: 네비게이션 / 타입 변경

#### `types/index.ts` 변경
```typescript
// RootStackParamList에 추가:
Subscription: { source?: string };  // source: 어디서 진입했는지 추적
```

#### `AppNavigator.tsx` 변경
```typescript
// SubscriptionScreen import 추가
// Stack.Screen 등록 (presentation: 'modal')
<Stack.Screen
  name="Subscription"
  component={SubscriptionScreen}
  options={{ presentation: 'modal' }}
/>
```

---

## 5. 파일 변경 요약

### 신규 파일
| 파일 | 설명 |
|------|------|
| `src/services/purchaseService.ts` | RevenueCat 초기화, 구독 구매/복원/상태 조회 |
| `src/contexts/PremiumContext.tsx` | 프리미엄 상태 Context + usePremium 훅 |
| `src/components/PremiumLock.tsx` | 프리미엄 잠금 오버레이 공통 컴포넌트 |
| `src/services/adService.ts` | AdMob 전면 광고 관리 |

### 수정 파일
| 파일 | 변경 내용 |
|------|-----------|
| `App.tsx` | PremiumProvider 래핑, purchaseService 초기화 |
| `src/types/index.ts` | Subscription 라우트 타입 추가 |
| `src/navigation/AppNavigator.tsx` | SubscriptionScreen 스택 등록 |
| `src/screens/SubscriptionScreen.tsx` | 플레이스홀더 → 실제 결제 UI 전체 리디자인 |
| `src/screens/SettingsScreen.tsx` | 프리미엄 배너 카드 추가 |
| `src/screens/RecordScreen.tsx` | 월간 작성 횟수 체크 + 초과 시 모달 |
| `src/screens/ConvertingScreen.tsx` | AI 모델 분기 (gpt-4o / gpt-4o-mini) |
| `src/screens/AudioReflectionScreen.tsx` | PremiumLock 적용 (전체 잠금) |
| `src/screens/EmotionTrendScreen.tsx` | 기간 탭 제한 (Free: 7일만) |
| `src/screens/MoodAnalysisScreen.tsx` | 하위 3섹션 PremiumLock 적용 |
| `src/screens/EmotionGuideScreen.tsx` | PremiumLock 적용 (전체 잠금) |
| `src/screens/WeeklyReportScreen.tsx` | PremiumLock 적용 (전체 잠금) |
| `src/screens/ReportHistoryScreen.tsx` | PremiumLock 적용 (전체 잠금) |
| `src/screens/HomeScreen.tsx` | 잠금 카드 뱃지 + 프리미엄 유도 |
| `src/screens/InsightsScreen.tsx` | 주간 리포트 카드 잠금 처리 |
| `src/screens/DiaryCompleteScreen.tsx` | 광고 노출 로직 추가 |
| `src/services/diaryDatabase.ts` | getMonthlyDiaryCount() 함수 추가 |
| `src/services/aiService.ts` | AI 모델 파라미터 외부 주입 대응 |
| `app.json` | AdMob App ID 설정 |
| `package.json` | react-native-purchases, react-native-google-mobile-ads 추가 |

---

## 6. 무드 분석 기본/심화 구분 상세

### Free (기본) — 공개 섹션
1. **오늘의 주요 감정 + 강도 게이지** (1~5)
2. **감정 밸런스** (긍정/중립/부정 비율 + 균형점수)

### Premium (심화) — 잠금 섹션
3. **주요 감정 조합 분석** → PremiumLock
4. **일기 텍스트 키워드 추출** → PremiumLock
5. **최근 7일 감정 강도 차트** → PremiumLock

> 기본 2개로 "오늘 내 감정이 어떤지"는 무료로 보여주고,
> 심층 분석(조합/키워드/차트)은 프리미엄으로 두어 업그레이드 동기 부여

---

## 7. 추후 구현 (문서 기록만)

### 과거의 나 보기 (F-004) — Premium 전용
- 1개월/3개월 전 같은 날 일기 AI 요약
- 두 시점 간 감정/고민 변화 자연어 비교
- "오늘로부터 N개월 전, 당신은 이런 하루를 보냈어요" 카드 UI
- 일기 30개 이상 시 자동 활성화

### PDF 내보내기 (F-007)
- 월간/연간 감정 성장 리포트 PDF 생성
- Free: 건당 2,900원 (인앱 일회성 소비 아이템, RevenueCat 처리)
- Premium: 무제한 무료

---

## 8. 구현 순서 요약

| 순서 | 작업 | 주요 파일 |
|------|------|-----------|
| **Step 1** | 구독 인프라 (RevenueCat + Context + DB) | purchaseService, PremiumContext, diaryDatabase |
| **Step 2** | SubscriptionScreen 리디자인 | SubscriptionScreen, AppNavigator, types |
| **Step 3** | 기존 화면 프리미엄 게이트 | PremiumLock + 12개 화면 수정 |
| **Step 4** | 광고 연동 (AdMob) | adService, DiaryCompleteScreen, app.json |
