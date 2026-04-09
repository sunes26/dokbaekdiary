import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { RootStackParamList, TabParamList } from '../types';

import HomeScreen from '../screens/HomeScreen';
import CalendarScreen from '../screens/CalendarScreen';
import InsightsScreen from '../screens/InsightsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import RecordScreen from '../screens/RecordScreen';
import ConvertingScreen from '../screens/ConvertingScreen';
import DiaryEditScreen from '../screens/DiaryEditScreen';
import DiaryDetailScreen from '../screens/DiaryDetailScreen';
import AudioReflectionScreen from '../screens/AudioReflectionScreen';
import EmotionTrendScreen from '../screens/EmotionTrendScreen';
import MoodAnalysisScreen from '../screens/MoodAnalysisScreen';
import EmotionGuideScreen from '../screens/EmotionGuideScreen';
import WeeklyReportScreen from '../screens/WeeklyReportScreen';
import ReportHistoryScreen from '../screens/ReportHistoryScreen';
import DiarySearchScreen from '../screens/DiarySearchScreen';
import DiaryCompleteScreen from '../screens/DiaryCompleteScreen';
import DiaryListScreen from '../screens/DiaryListScreen';
import SubscriptionScreen from '../screens/SubscriptionScreen';
import TermsOfServiceScreen from '../screens/TermsOfServiceScreen';
import PrivacyPolicyScreen from '../screens/PrivacyPolicyScreen';

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.borderLight,
          borderTopLeftRadius: 24,
          borderTopRightRadius: 24,
          height: 80,
          paddingBottom: 16,
          paddingTop: 10,
          position: 'absolute',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.02,
          shadowRadius: 10,
          elevation: 5,
        },
        tabBarActiveTintColor: COLORS.peachDark,
        tabBarInactiveTintColor: COLORS.tabInactive,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: '홈',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Calendar"
        component={CalendarScreen}
        options={{
          tabBarLabel: '탐색',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="search" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Insights"
        component={InsightsScreen}
        options={{
          tabBarLabel: '인사이트',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bar-chart" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: '프로필',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen
        name="Record"
        component={RecordScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
      <Stack.Screen
        name="Converting"
        component={ConvertingScreen}
        options={{ animation: 'slide_from_bottom', gestureEnabled: false }}
      />
      <Stack.Screen
        name="DiaryEdit"
        component={DiaryEditScreen}
        options={{ animation: 'slide_from_bottom' }}
      />
      <Stack.Screen
        name="DiaryDetail"
        component={DiaryDetailScreen}
      />
      <Stack.Screen
        name="AudioReflection"
        component={AudioReflectionScreen}
      />
      <Stack.Screen
        name="EmotionTrend"
        component={EmotionTrendScreen}
      />
      <Stack.Screen
        name="MoodAnalysis"
        component={MoodAnalysisScreen}
      />
      <Stack.Screen
        name="EmotionGuide"
        component={EmotionGuideScreen}
      />
      <Stack.Screen
        name="WeeklyReport"
        component={WeeklyReportScreen}
      />
      <Stack.Screen
        name="ReportHistory"
        component={ReportHistoryScreen}
      />
      <Stack.Screen
        name="DiarySearch"
        component={DiarySearchScreen}
      />
      <Stack.Screen
        name="DiaryComplete"
        component={DiaryCompleteScreen}
        options={{ animation: 'slide_from_bottom', gestureEnabled: false }}
      />
      <Stack.Screen
        name="DiaryList"
        component={DiaryListScreen}
      />
      <Stack.Screen
        name="Subscription"
        component={SubscriptionScreen}
        options={{ presentation: 'card' }}
      />
      <Stack.Screen
        name="TermsOfService"
        component={TermsOfServiceScreen}
      />
      <Stack.Screen
        name="PrivacyPolicy"
        component={PrivacyPolicyScreen}
      />
    </Stack.Navigator>
  );
}
