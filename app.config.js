require('dotenv').config();

module.exports = {
  expo: {
    name: '독백일기',
    slug: 'dokbaek-diary',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    splash: {
      image: './assets/splash-icon.png',
      resizeMode: 'contain',
      backgroundColor: '#F2EDE7',
    },
    ios: {
      supportsTablet: false,
      infoPlist: {
        NSMicrophoneUsageDescription: '음성 일기를 녹음하기 위해 마이크 접근이 필요합니다.',
      },
    },
    android: {
      package: 'com.oceancode.dokbaekdiary',
      versionCode: 2,
      googleServicesFile: process.env.GOOGLE_SERVICES_JSON || './google-services.json',
      adaptiveIcon: {
        backgroundColor: '#F2EDE7',
        foregroundImage: './assets/android-icon-foreground.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
      permissions: ['RECORD_AUDIO'],
      predictiveBackGestureEnabled: false,
    },
    web: {
      favicon: './assets/favicon.png',
    },
    scheme: 'dokbaek-diary',
    updates: {
      url: 'https://u.expo.dev/52e5b624-a961-4f67-8841-6748a8554e92',
    },
    runtimeVersion: {
      policy: 'appVersion',
    },
    plugins: [
      'expo-asset',
      'expo-audio',
      'expo-sqlite',
      ['expo-notifications', { sounds: [] }],
      'expo-splash-screen',
      'expo-web-browser',
      '@react-native-google-signin/google-signin',
      [
        'react-native-google-mobile-ads',
        {
          androidAppId: (() => {
          if (!process.env.ADMOB_APP_ID) throw new Error('ADMOB_APP_ID env var is required for build');
          return process.env.ADMOB_APP_ID;
        })(),
        },
      ],
    ],
    extra: {
      functionsBaseUrl: process.env.FUNCTIONS_BASE_URL || '',
      revenuecatApiKey: process.env.REVENUECAT_API_KEY || '',
      admobInterstitialId: process.env.ADMOB_INTERSTITIAL_ID || '',
      admobRewardedId: process.env.ADMOB_REWARDED_ID || '',
      firebaseApiKey: process.env.FIREBASE_API_KEY || '',
      firebaseAuthDomain: process.env.FIREBASE_AUTH_DOMAIN || '',
      firebaseProjectId: process.env.FIREBASE_PROJECT_ID || '',
      firebaseStorageBucket: process.env.FIREBASE_STORAGE_BUCKET || '',
      firebaseMessagingSenderId: process.env.FIREBASE_MESSAGING_SENDER_ID || '',
      firebaseAppId: process.env.FIREBASE_APP_ID || '',
      googleWebClientId: process.env.GOOGLE_WEB_CLIENT_ID || '',
      googleAndroidClientId: process.env.GOOGLE_ANDROID_CLIENT_ID || '',
      eas: {
        projectId: '52e5b624-a961-4f67-8841-6748a8554e92',
      },
    },
  },
};
