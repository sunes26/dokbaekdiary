import React, { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../constants/theme';
import { RootStackParamList, Diary } from '../types';
import { searchDiaries } from '../services/diaryDatabase';
import { SEARCH_CONFIG } from '../constants/config';
import EmotionTag from '../components/EmotionTag';
import { formatKoreanDateFromObj } from '../utils/date';

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function DiarySearchScreen() {
  const navigation = useNavigation<Nav>();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Diary[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const inputRef = useRef<TextInput>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const executeSearch = useCallback(async (text: string) => {
    if (text.trim().length < SEARCH_CONFIG.MIN_QUERY_LENGTH) {
      setResults([]);
      setHasSearched(false);
      return;
    }
    try {
      const data = await searchDiaries(text.trim());
      setResults(data);
      setHasSearched(true);
    } catch {
      setResults([]);
      setHasSearched(true);
    }
  }, []);

  function handleSearch(text: string) {
    setQuery(text);
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      executeSearch(text);
    }, SEARCH_CONFIG.DEBOUNCE_MS);
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  // Memoize the escaped regex for highlighting
  const escapedQuery = useMemo(() => {
    if (!query.trim()) return null;
    return new RegExp(
      `(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`,
      'gi',
    );
  }, [query]);

  function formatDate(dateStr: string): string {
    return formatKoreanDateFromObj(new Date(dateStr + 'T00:00:00'));
  }

  function highlightText(text: string, _keyword: string): React.ReactNode {
    if (!escapedQuery) return text;
    const parts = text.split(escapedQuery);
    return parts.map((part, i) =>
      i % 2 === 1 ? (
        <Text key={i} style={styles.highlight}>{part}</Text>
      ) : (
        <Text key={i}>{part}</Text>
      )
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>일기 검색</Text>
        <View style={{ width: 32 }} />
      </View>

      {/* Search Input */}
      <View style={styles.searchRow}>
        <View style={styles.searchInputContainer}>
          <Ionicons name="search" size={18} color={COLORS.tabInactive} />
          <TextInput
            ref={inputRef}
            style={styles.searchInput}
            placeholder="검색어를 입력하세요"
            placeholderTextColor={COLORS.tabInactive}
            value={query}
            onChangeText={handleSearch}
            autoFocus
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.tabInactive} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Results */}
      {hasSearched && results.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="document-text-outline" size={48} color={COLORS.tabInactive} />
          <Text style={styles.emptyText}>검색 결과가 없어요</Text>
          <Text style={styles.emptySubtext}>다른 키워드로 검색해 보세요</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.resultCard}
              activeOpacity={0.7}
              onPress={() => navigation.navigate('DiaryDetail', { diaryId: item.id })}
            >
              <View style={styles.resultHeader}>
                <Text style={styles.resultDate}>{formatDate(item.date)}</Text>
                <EmotionTag emotion={item.primaryEmotion} />
              </View>
              <Text style={styles.resultText} numberOfLines={3}>
                {highlightText(item.text, query)}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}

      {!hasSearched && (
        <View style={styles.emptyState}>
          <Ionicons name="search-outline" size={48} color={COLORS.tabInactive} />
          <Text style={styles.emptyText}>일기 내용을 검색해 보세요</Text>
          <Text style={styles.emptySubtext}>2글자 이상 입력하면 검색됩니다</Text>
        </View>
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
  searchRow: {
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    padding: 0,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  resultCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  resultDate: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  resultText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 22,
  },
  highlight: {
    backgroundColor: '#FDF3DB',
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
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
