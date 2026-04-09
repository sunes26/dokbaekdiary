import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { RootStackParamList } from '../types';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const LAST_UPDATED = '2026년 4월 8일';
const SERVICE_NAME = '독백일기';
const COMPANY_NAME = 'Ocean Code';
const CONTACT_EMAIL = 'oceancode0321@gmail.com';

interface Section {
  title: string;
  content: string;
}

const SECTIONS: Section[] = [
  {
    title: '1. 수집하는 개인정보',
    content: `${COMPANY_NAME}(이하 "회사")는 ${SERVICE_NAME} 서비스 제공을 위해 다음 정보를 수집합니다.\n\n• 필수 수집 항목: 이메일 주소, 닉네임\n• 서비스 이용 시 자동 수집: 기기 정보(OS 버전, 기기 모델), 앱 사용 기록\n• 음성 일기 작성 시: 음성 녹음 데이터, AI 변환 텍스트, 감정 분석 결과\n\nGoogle 계정으로 로그인 시 Google에서 제공하는 이메일 주소와 이름이 수집됩니다.`,
  },
  {
    title: '2. 개인정보의 이용 목적',
    content: `수집된 개인정보는 다음 목적으로만 사용됩니다.\n\n• 서비스 제공 및 운영: 회원 식별, 일기 작성/저장/조회\n• AI 기능 제공: 음성-텍스트 변환(STT), 일기 생성, 감정 분석\n• 서비스 개선: 이용 통계 분석, 오류 진단\n• 구독 관리: 프리미엄 구독 상태 확인 및 관리\n• 알림 서비스: 일기 작성 리마인더, 주간 리포트 알림`,
  },
  {
    title: '3. 개인정보의 보관 및 파기',
    content: `• 회원 탈퇴 시: 모든 개인정보를 즉시 파기합니다.\n• 음성 녹음 원본: AI 변환 처리 후 서버에서 30일 이내 자동 삭제됩니다.\n• 일기 데이터: 회원 탈퇴 시까지 보관되며, 탈퇴 시 모든 데이터가 삭제됩니다.\n• 결제 기록: 관련 법령(전자상거래법)에 따라 5년간 보관 후 파기합니다.\n\n이용자는 앱 내 설정에서 언제든지 계정 삭제를 통해 모든 데이터의 즉시 삭제를 요청할 수 있습니다.`,
  },
  {
    title: '4. 제3자 제공 및 위탁',
    content: `회사는 이용자의 개인정보를 원칙적으로 제3자에게 제공하지 않습니다. 다만, 서비스 운영을 위해 다음과 같이 처리를 위탁합니다.\n\n• Firebase (Google): 인증, 데이터 저장, 클라우드 기능\n• OpenAI: 음성-텍스트 변환 및 AI 일기 생성 (음성 데이터는 처리 후 즉시 삭제)\n• RevenueCat: 구독 결제 관리\n• Google AdMob: 광고 서비스 제공 (비프리미엄 이용자)\n\n각 서비스 제공자는 해당 서비스 제공 목적으로만 개인정보를 처리하며, 독자적인 개인정보처리방침을 따릅니다.`,
  },
  {
    title: '5. 이용자의 권리',
    content: `이용자는 다음 권리를 행사할 수 있습니다.\n\n• 개인정보 열람 요청: 수집된 개인정보의 확인\n• 개인정보 수정: 닉네임 등 개인정보 변경\n• 계정 삭제: 앱 내 설정에서 즉시 계정 삭제 가능\n• 동의 철회: 서비스 이용 동의를 언제든지 철회 가능\n• 알림 거부: 푸시 알림 수신을 거부할 수 있습니다.\n\n위 권리 행사는 앱 내 설정 또는 아래 연락처를 통해 가능합니다.`,
  },
  {
    title: '6. 개인정보의 안전성 확보 조치',
    content: `회사는 이용자의 개인정보를 안전하게 관리하기 위해 다음 조치를 취합니다.\n\n• 데이터 암호화: 전송 및 저장 시 SSL/TLS 암호화 적용\n• 접근 통제: Firebase 보안 규칙을 통한 데이터 접근 제어\n• 로컬 데이터 보호: 기기 내 SQLite 데이터베이스 암호화\n• 정기 점검: 보안 취약점 정기 점검 및 업데이트`,
  },
  {
    title: '7. 쿠키 및 자동 수집 장치',
    content: `${SERVICE_NAME}은 모바일 앱으로서 웹 쿠키를 사용하지 않습니다.\n\n다만, 서비스 개선 및 광고 제공을 위해 Google AdMob이 기기 광고 식별자(ADID)를 수집할 수 있습니다. 이용자는 기기 설정에서 광고 추적을 제한할 수 있습니다.`,
  },
  {
    title: '8. 개인정보처리방침의 변경',
    content: `본 방침은 관련 법령 및 서비스 정책 변경에 따라 수정될 수 있습니다.\n\n변경 시 앱 내 공지를 통해 사전 고지하며, 중요한 변경의 경우 별도의 동의 절차를 진행합니다.\n\n본 방침은 ${LAST_UPDATED}부터 시행됩니다.`,
  },
];

export default function PrivacyPolicyScreen() {
  const navigation = useNavigation<Nav>();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>개인정보처리방침</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        <Text style={styles.lastUpdated}>최종 업데이트: {LAST_UPDATED}</Text>

        <View style={styles.introCard}>
          <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.peachDark} />
          <Text style={styles.introText}>
            {COMPANY_NAME}는 이용자의 개인정보를 소중히 보호합니다. 본 방침은 {SERVICE_NAME} 서비스에서 수집하는 개인정보와 그 처리에 관한 사항을 안내합니다.
          </Text>
        </View>

        {SECTIONS.map((section, index) => (
          <View key={index} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.sectionContent}>{section.content}</Text>
          </View>
        ))}

        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>개인정보 관련 문의</Text>
          <Text style={styles.contactText}>
            개인정보 처리에 관한 문의사항은 아래로 연락해 주세요.
          </Text>
          <Text style={styles.contactLabel}>개인정보 보호 책임자: {COMPANY_NAME}</Text>
          <Text style={styles.contactEmail}>{CONTACT_EMAIL}</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.appBg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    backgroundColor: COLORS.white,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.appBg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    padding: 24,
    paddingBottom: 48,
    gap: 16,
  },
  lastUpdated: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 4,
  },
  introCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: COLORS.peachLight,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  introText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  section: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.peachDark,
  },
  sectionContent: {
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 22,
  },
  contactCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  contactTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  contactText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  contactLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  contactEmail: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.peachDark,
  },
});
