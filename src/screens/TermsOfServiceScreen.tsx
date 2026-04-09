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
    title: '제1조 (목적)',
    content: `본 약관은 ${COMPANY_NAME}(이하 "회사")이 제공하는 ${SERVICE_NAME} 모바일 애플리케이션 서비스(이하 "서비스")의 이용과 관련하여 회사와 이용자 간의 권리, 의무 및 책임사항을 규정함을 목적으로 합니다.`,
  },
  {
    title: '제2조 (정의)',
    content: `① "서비스"란 회사가 제공하는 ${SERVICE_NAME} 음성 일기 애플리케이션 및 관련 서비스를 의미합니다.\n\n② "이용자"란 본 약관에 동의하고 서비스를 이용하는 자를 의미합니다.\n\n③ "프리미엄 서비스"란 월간 또는 연간 구독을 통해 제공되는 유료 기능을 의미합니다.`,
  },
  {
    title: '제3조 (약관의 효력 및 변경)',
    content: `① 본 약관은 서비스를 이용하고자 하는 모든 이용자에게 적용됩니다.\n\n② 회사는 관련 법령에 위배되지 않는 범위에서 본 약관을 변경할 수 있으며, 변경 시 애플리케이션 내 공지 또는 이메일을 통해 사전 고지합니다.\n\n③ 이용자가 변경된 약관에 동의하지 않을 경우 서비스 이용을 중단하고 탈퇴할 수 있습니다.`,
  },
  {
    title: '제4조 (서비스 제공)',
    content: `① 회사는 다음 서비스를 제공합니다:\n\n• 음성 녹음을 통한 일기 작성\n• AI 기반 음성 텍스트 변환(STT) 및 일기 생성\n• 감정 분석 및 감정 기록 기능\n• 주간 AI 감정 리포트\n• 음성 플레이백(그날의 목소리)\n\n② 일부 기능은 프리미엄 구독이 필요합니다.\n\n③ 회사는 서비스 품질 향상을 위해 사전 고지 없이 기능을 변경하거나 추가할 수 있습니다.`,
  },
  {
    title: '제5조 (유료 서비스 및 결제)',
    content: `① 프리미엄 구독은 월간(매월 자동 갱신) 또는 연간(매년 자동 갱신) 방식으로 제공됩니다.\n\n② 구독 요금은 각 앱스토어(App Store, Google Play)의 결제 시스템을 통해 처리됩니다.\n\n③ 구독은 현재 구독 기간 종료 24시간 전에 취소하지 않으면 자동 갱신됩니다.\n\n④ 구독 취소는 각 앱스토어의 구독 관리 메뉴에서 직접 처리해야 합니다.\n\n⑤ 관련 법령에서 별도로 정한 경우를 제외하고, 이미 결제된 구독 요금은 환불되지 않습니다.`,
  },
  {
    title: '제6조 (개인정보 보호)',
    content: `① 회사는 이용자의 개인정보를 관련 법령 및 개인정보처리방침에 따라 처리합니다.\n\n② 수집하는 개인정보:\n• 이메일 주소, 닉네임 (계정 생성 시)\n• 음성 녹음 데이터 (일기 작성 시)\n• 감정 분석 데이터 (서비스 제공 목적)\n\n③ 음성 데이터는 AI 변환 처리 후 암호화되어 저장되며, 제3자에게 제공되지 않습니다.\n\n④ 이용자는 언제든지 계정 탈퇴를 통해 모든 개인정보의 삭제를 요청할 수 있습니다.\n\n⑤ 자세한 내용은 개인정보처리방침을 참조하시기 바랍니다.`,
  },
  {
    title: '제7조 (이용자의 의무)',
    content: `이용자는 다음 행위를 하지 않아야 합니다:\n\n① 타인의 개인정보를 도용하거나 허위 정보로 가입하는 행위\n\n② 서비스를 이용하여 타인의 명예를 훼손하거나 불법 콘텐츠를 생성하는 행위\n\n③ 서비스의 정상적인 운영을 방해하는 행위\n\n④ 회사의 지식재산권을 침해하는 행위\n\n⑤ 관련 법령에 위반되는 행위`,
  },
  {
    title: '제8조 (서비스 중단)',
    content: `① 회사는 시스템 점검, 장애, 천재지변 등 불가피한 사유로 서비스를 일시 중단할 수 있습니다.\n\n② 서비스 중단 시 가능한 경우 사전 고지하며, 긴급 상황의 경우 사후 고지할 수 있습니다.\n\n③ 회사는 서비스 중단으로 인한 손해에 대해 회사의 고의 또는 중과실이 없는 한 책임을 지지 않습니다.`,
  },
  {
    title: '제9조 (책임 제한)',
    content: `① 회사는 이용자가 서비스를 이용하여 얻은 정보로 인해 발생한 손해에 대해 책임을 지지 않습니다.\n\n② AI가 생성한 일기 및 감정 분석 결과는 참고용이며, 전문적인 심리 상담을 대체하지 않습니다.\n\n③ 이용자의 귀책사유로 인한 서비스 이용 장애에 대해 회사는 책임을 지지 않습니다.`,
  },
  {
    title: '제10조 (분쟁 해결)',
    content: `① 서비스 이용과 관련한 분쟁은 당사자 간 협의를 통해 우선 해결합니다.\n\n② 협의가 이루어지지 않을 경우, 관련 법령에 따른 절차에 따릅니다.\n\n③ 서비스 이용에 관한 문의사항은 아래 연락처로 문의하시기 바랍니다:\n${CONTACT_EMAIL}`,
  },
];

export default function TermsOfServiceScreen() {
  const navigation = useNavigation<Nav>();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>이용약관</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
        <Text style={styles.lastUpdated}>최종 업데이트: {LAST_UPDATED}</Text>

        <View style={styles.introCard}>
          <Ionicons name="document-text-outline" size={20} color={COLORS.peachDark} />
          <Text style={styles.introText}>
            {SERVICE_NAME} 서비스를 이용해 주셔서 감사합니다. 아래 약관을 주의 깊게 읽어보시기 바랍니다.
          </Text>
        </View>

        {SECTIONS.map((section, index) => (
          <View key={index} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <Text style={styles.sectionContent}>{section.content}</Text>
          </View>
        ))}

        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>문의하기</Text>
          <Text style={styles.contactText}>
            서비스 이용 중 궁금한 사항이 있으시면 언제든지 연락해 주세요.
          </Text>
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
  contactEmail: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.peachDark,
  },
});
