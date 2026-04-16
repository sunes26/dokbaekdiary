import { InterstitialAd, RewardedAd, AdEventType, RewardedAdEventType, TestIds } from 'react-native-google-mobile-ads';
import Constants from 'expo-constants';
import { logWarn } from '../utils/logger';

function getInterstitialAdUnitId(): string {
  if (__DEV__) return TestIds.INTERSTITIAL;
  return Constants.expoConfig?.extra?.admobInterstitialId || TestIds.INTERSTITIAL;
}

function getRewardedAdUnitId(): string {
  if (__DEV__) return TestIds.REWARDED;
  return Constants.expoConfig?.extra?.admobRewardedId || TestIds.REWARDED;
}

let interstitial: InterstitialAd | null = null;
let isAdLoaded = false;
let interstitialUnsubscribers: Array<() => void> = [];

export function preloadInterstitial(): void {
  try {
    // 이전 리스너 정리 (메모리 누수 방지)
    interstitialUnsubscribers.forEach(unsub => unsub());
    interstitialUnsubscribers = [];

    interstitial = InterstitialAd.createForAdRequest(getInterstitialAdUnitId());

    interstitialUnsubscribers.push(
      interstitial.addAdEventListener(AdEventType.LOADED, () => {
        isAdLoaded = true;
      })
    );

    interstitialUnsubscribers.push(
      interstitial.addAdEventListener(AdEventType.CLOSED, () => {
        isAdLoaded = false;
        interstitial?.load();
      })
    );

    interstitialUnsubscribers.push(
      interstitial.addAdEventListener(AdEventType.ERROR, () => {
        isAdLoaded = false;
      })
    );

    interstitial.load();
  } catch (err) {
    logWarn('Ad', 'Interstitial preload failed', err);
  }
}

/**
 * 전면 광고를 표시하고 광고가 닫힐 때까지 기다림
 * 광고가 로드되지 않았으면 즉시 resolve
 */
export function showInterstitialAsync(): Promise<void> {
  return new Promise((resolve) => {
    if (!isAdLoaded || !interstitial) {
      resolve();
      return;
    }

    const closeListener = interstitial.addAdEventListener(AdEventType.CLOSED, () => {
      closeListener();
      resolve();
    });

    const errorListener = interstitial.addAdEventListener(AdEventType.ERROR, () => {
      errorListener();
      resolve();
    });

    isAdLoaded = false;
    interstitial.show();
  });
}

// ─── Rewarded Ad ───

let rewarded: RewardedAd | null = null;
let isRewardedLoaded = false;
let rewardedUnsubscribers: Array<() => void> = [];

export function preloadRewarded(): void {
  try {
    // 이전 리스너 정리 (메모리 누수 방지)
    rewardedUnsubscribers.forEach(unsub => unsub());
    rewardedUnsubscribers = [];

    rewarded = RewardedAd.createForAdRequest(getRewardedAdUnitId());

    rewardedUnsubscribers.push(
      rewarded.addAdEventListener(AdEventType.LOADED, () => {
        isRewardedLoaded = true;
      })
    );

    rewardedUnsubscribers.push(
      rewarded.addAdEventListener(AdEventType.CLOSED, () => {
        isRewardedLoaded = false;
        rewarded?.load();
      })
    );

    rewardedUnsubscribers.push(
      rewarded.addAdEventListener(AdEventType.ERROR, () => {
        isRewardedLoaded = false;
      })
    );

    rewarded.load();
  } catch (err) {
    logWarn('Ad', 'Rewarded preload failed', err);
  }
}

/**
 * 보상형 광고를 표시하고 보상 획득 여부를 반환
 * 광고가 로드되지 않았으면 false 반환
 */
export function showRewardedAdAsync(): Promise<boolean> {
  return new Promise((resolve) => {
    if (!isRewardedLoaded || !rewarded) {
      resolve(false);
      return;
    }

    let earned = false;

    const rewardListener = rewarded.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      () => {
        earned = true;
      },
    );

    const closeListener = rewarded.addAdEventListener(AdEventType.CLOSED, () => {
      rewardListener();
      closeListener();
      resolve(earned);
    });

    const errorListener = rewarded.addAdEventListener(AdEventType.ERROR, () => {
      rewardListener();
      errorListener();
      resolve(false);
    });

    isRewardedLoaded = false;
    rewarded.show();
  });
}

export function isRewardedAdReady(): boolean {
  return isRewardedLoaded;
}
