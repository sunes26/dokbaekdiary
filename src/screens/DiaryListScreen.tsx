import React, { useState, useCallback, useRef } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { RootStackParamList, Diary } from '../types';
import { getDiariesPaginated, getTotalDiaryCount } from '../services/diaryDatabase';
import { PAGINATION_CONFIG } from '../constants/config';
import DiaryCard from '../components/DiaryCard';
import LoadErrorView from '../components/LoadErrorView';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function DiaryListScreen() {
  const navigation = useNavigation<Nav>();
  const [diaries, setDiaries] = useState<Diary[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const isLoadingRef = useRef(false);

  function loadData() {
    if (isLoadingRef.current) return;
    setLoadError(false);
    isLoadingRef.current = true;
    Promise.all([
      getDiariesPaginated(0, PAGINATION_CONFIG.PAGE_SIZE),
      getTotalDiaryCount(),
    ])
      .then(([result, count]) => {
        setDiaries(result.diaries);
        setHasMore(result.hasMore);
        setTotalCount(count);
      })
      .catch(() => setLoadError(true))
      .finally(() => { isLoadingRef.current = false; });
  }

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  async function loadMore() {
    if (!hasMore || isLoadingRef.current || loadingMore) return;
    setLoadingMore(true);
    try {
      const result = await getDiariesPaginated(diaries.length, PAGINATION_CONFIG.PAGE_SIZE);
      setDiaries(prev => [...prev, ...result.diaries]);
      setHasMore(result.hasMore);
    } catch {
      // silently fail for pagination
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>모든 일기</Text>
        <Text style={styles.countBadge}>총 {totalCount}개</Text>
      </View>

      {loadError && diaries.length === 0 ? (
        <LoadErrorView onRetry={loadData} />
      ) : diaries.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="document-text-outline" size={48} color={COLORS.tabInactive} />
          <Text style={styles.emptyText}>아직 작성한 일기가 없어요</Text>
          <Text style={styles.emptySubtext}>음성으로 하루를 기록해 보세요</Text>
        </View>
      ) : (
        <FlatList
          data={diaries}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <DiaryCard
              diary={item}
              onPress={() => navigation.navigate('DiaryDetail', { diaryId: item.id })}
            />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator
                size="small"
                color={COLORS.peach}
                style={{ paddingVertical: 20 }}
              />
            ) : null
          }
        />
      )}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 16,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  countBadge: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  listContent: {
    padding: 24,
    paddingBottom: 40,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  emptySubtext: {
    fontSize: 13,
    color: COLORS.tabInactive,
  },
});
