import React, { useCallback, useState } from 'react';
import {
  Alert,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';
import AppButton from '@/components/ui/AppButton';
import SectionHeader from '@/components/ui/SectionHeader';
import { theme } from '@/theme';
import type { HistoryItem } from '@/modules/history/types';
import type { AIResult } from '@/modules/ai/types';
import {
  clearHistory,
  getHistory,
  deleteHistoryItem,
  clearAIWheelSpins,
} from '@/services/storage/historyStorage';
import { clearAIHistory, getAIHistory } from '@/services/storage/aiHistoryStorage';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';

type CategoryKey = 'custom' | 'preset' | 'ai';
type TimeGroup = 'Today' | 'Yesterday' | 'This Week' | 'Older';

type AIHistoryCard = {
  id: string;
  title: string;
  prompt: string;
  suggestions: { id: string; label: string; reason: string }[];
  createdAt: number;
  type: 'ai_session';
};

type WheelHistoryCard = HistoryItem & { type: 'wheel_spin' };

type UnifiedAIItem = AIHistoryCard | WheelHistoryCard;

interface SectionData {
  title: TimeGroup;
  data: UnifiedAIItem[];
}

interface WheelSectionData {
  title: TimeGroup;
  data: HistoryItem[];
}

// Display labels now come from i18n via history.categories.<key> — this only keeps structural data
const CATEGORY_CONFIG: Record<
  CategoryKey,
  { icon: keyof typeof Ionicons.glyphMap; color: string }
> = {
  custom: {
    icon: 'construct-outline',
    color: theme.colors.primary,
  },
  preset: {
    icon: 'grid-outline',
    color: '#A78BFA',
  },
  ai: {
    icon: 'sparkles-outline',
    color: '#34D399',
  },
};

function getTimeGroup(timestamp: number): TimeGroup {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 86400000;
  const startOfWeek = startOfToday - now.getDay() * 86400000;

  if (timestamp >= startOfToday) return 'Today';
  if (timestamp >= startOfYesterday) return 'Yesterday';
  if (timestamp >= startOfWeek) return 'This Week';
  return 'Older';
}

const TIME_GROUP_ORDER: TimeGroup[] = ['Today', 'Yesterday', 'This Week', 'Older'];

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function groupWheelByCategory(items: HistoryItem[]): Record<'custom' | 'preset', HistoryItem[]> {
  const groups: Record<'custom' | 'preset', HistoryItem[]> = { custom: [], preset: [] };
  for (const item of items) {
    const key = item.sourceType === 'preset' ? 'preset' : 'custom';
    groups[key].push(item);
  }
  return groups;
}

function buildWheelSections(items: HistoryItem[]): WheelSectionData[] {
  const byTime: Record<TimeGroup, HistoryItem[]> = {
    Today: [],
    Yesterday: [],
    'This Week': [],
    Older: [],
  };
  for (const item of items) {
    byTime[getTimeGroup(item.createdAt)].push(item);
  }
  return TIME_GROUP_ORDER.filter((g) => byTime[g].length > 0).map((g) => ({
    title: g,
    data: byTime[g],
  }));
}

function buildAISections(aiSessions: AIResult[], aiWheelSpins: HistoryItem[]): SectionData[] {
  const sessionCards: AIHistoryCard[] = aiSessions.map((s) => ({
    id: `session-${s.createdAt}`,
    title: s.title,
    prompt: s.prompt,
    suggestions: s.suggestions,
    createdAt: s.createdAt,
    type: 'ai_session',
  }));

  const spinCards: WheelHistoryCard[] = aiWheelSpins.map((w) => ({
    ...w,
    type: 'wheel_spin',
  }));

  const allItems: UnifiedAIItem[] = [...sessionCards, ...spinCards].sort(
    (a, b) => b.createdAt - a.createdAt
  );

  const byTime: Record<TimeGroup, UnifiedAIItem[]> = {
    Today: [],
    Yesterday: [],
    'This Week': [],
    Older: [],
  };
  for (const item of allItems) {
    byTime[getTimeGroup(item.createdAt)].push(item);
  }

  return TIME_GROUP_ORDER.filter((g) => byTime[g].length > 0).map((g) => ({
    title: g,
    data: byTime[g],
  }));
}

function CategoryTab({
  categoryKey,
  active,
  count,
  onPress,
}: {
  categoryKey: CategoryKey;
  active: boolean;
  count: number;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const config = CATEGORY_CONFIG[categoryKey];
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      style={[styles.tab, active && styles.tabActive]}
      onPress={onPress}
    >
      <Ionicons name={config.icon} size={15} color={active ? theme.colors.white : config.color} />
      <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
        {t(`history.categories.${categoryKey}`)}
      </Text>
      {count > 0 && (
        <View style={[styles.tabBadge, active && styles.tabBadgeActive]}>
          <Text style={[styles.tabBadgeText, active && styles.tabBadgeTextActive]}>{count}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

function TimeGroupHeader({ title }: { title: TimeGroup }) {
  const { t } = useTranslation();
  return (
    <View style={styles.timeHeader}>
      <View style={styles.timeHeaderLine} />
      <Text style={styles.timeHeaderText}>{t(`history.timeGroups.${title}`)}</Text>
      <View style={styles.timeHeaderLine} />
    </View>
  );
}

function WheelCard({
  item,
  onDelete,
  onReuse,
}: {
  item: HistoryItem;
  onDelete: (id: string) => void;
  onReuse: (item: HistoryItem) => void;
}) {
  const { t } = useTranslation();
  const categoryKey = item.sourceType === 'preset' ? 'preset' : 'custom';
  const config = CATEGORY_CONFIG[categoryKey];

  return (
    <View style={styles.card}>
      <View style={styles.cardTopRow}>
        <View style={[styles.sourceChip, { borderColor: config.color + '44' }]}>
          <Ionicons name={config.icon} size={11} color={config.color} />
          <Text style={[styles.sourceChipText, { color: config.color }]}>
            {item.sourceLabel ?? t(`history.categories.${categoryKey}`)}
          </Text>
        </View>
        <Text style={styles.cardTime}>{formatTime(item.createdAt)}</Text>
      </View>

      <Text style={styles.cardTitle}>{item.wheelTitle}</Text>

      <View style={styles.winnerRow}>
        <Ionicons name="trophy-outline" size={13} color={theme.colors.primary} />
        <Text style={styles.winnerText}>{item.selectedLabel}</Text>
      </View>

      <View style={styles.optionChips}>
        {item.options.slice(0, 5).map((opt, i) => (
          <View
            key={i}
            style={[styles.optionChip, opt === item.selectedLabel && styles.optionChipWinner]}
          >
            <Text
              style={[
                styles.optionChipText,
                opt === item.selectedLabel && styles.optionChipTextWinner,
              ]}
            >
              {opt}
            </Text>
          </View>
        ))}
        {item.options.length > 5 && (
          <View style={styles.optionChip}>
            <Text style={styles.optionChipText}>+{item.options.length - 5}</Text>
          </View>
        )}
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.reuseButton} activeOpacity={0.8} onPress={() => onReuse(item)}>
          <Ionicons name="refresh-outline" size={13} color={theme.colors.primary} />
          <Text style={styles.reuseButtonText}>{t('history.spinAgain')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteButton} activeOpacity={0.8} onPress={() => onDelete(item.id)}>
          <Ionicons name="trash-outline" size={13} color={theme.colors.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function AISessionCard({
  item,
  onCreateWheel,
}: {
  item: AIHistoryCard;
  onCreateWheel: (item: AIHistoryCard) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.card}>
      <View style={styles.cardTopRow}>
        <View style={[styles.sourceChip, { borderColor: '#34D39944' }]}>
          <Ionicons name="sparkles-outline" size={11} color="#34D399" />
          <Text style={[styles.sourceChipText, { color: '#34D399' }]}>{t('history.aiSuggestionChip')}</Text>
        </View>
        <Text style={styles.cardTime}>{formatTime(item.createdAt)}</Text>
      </View>

      <Text style={styles.cardTitle}>{item.title}</Text>
      {item.prompt ? <Text style={styles.promptText} numberOfLines={2}>"{item.prompt}"</Text> : null}

      <View style={styles.optionChips}>
        {item.suggestions.slice(0, 5).map((s) => (
          <View key={s.id} style={styles.optionChip}>
            <Text style={styles.optionChipText}>{s.label}</Text>
          </View>
        ))}
        {item.suggestions.length > 5 && (
          <View style={styles.optionChip}>
            <Text style={styles.optionChipText}>+{item.suggestions.length - 5}</Text>
          </View>
        )}
      </View>

      <TouchableOpacity style={styles.reuseButton} activeOpacity={0.8} onPress={() => onCreateWheel(item)}>
        <Ionicons name="git-branch-outline" size={13} color={theme.colors.primary} />
        <Text style={styles.reuseButtonText}>{t('history.createWheelFromThis')}</Text>
      </TouchableOpacity>
    </View>
  );
}

function AIWheelCard({
  item,
  onDelete,
  onReuse,
}: {
  item: HistoryItem;
  onDelete: (id: string) => void;
  onReuse: (item: HistoryItem) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.card}>
      <View style={styles.cardTopRow}>
        <View style={[styles.sourceChip, { borderColor: '#34D39944' }]}>
          <Ionicons name="git-branch-outline" size={11} color="#34D399" />
          <Text style={[styles.sourceChipText, { color: '#34D399' }]}>{t('history.aiWheelSpinChip')}</Text>
        </View>
        <Text style={styles.cardTime}>{formatTime(item.createdAt)}</Text>
      </View>

      <Text style={styles.cardTitle}>{item.wheelTitle}</Text>

      <View style={styles.winnerRow}>
        <Ionicons name="trophy-outline" size={13} color={theme.colors.primary} />
        <Text style={styles.winnerText}>{item.selectedLabel}</Text>
      </View>

      <View style={styles.optionChips}>
        {item.options.slice(0, 5).map((opt, i) => (
          <View
            key={i}
            style={[styles.optionChip, opt === item.selectedLabel && styles.optionChipWinner]}
          >
            <Text
              style={[
                styles.optionChipText,
                opt === item.selectedLabel && styles.optionChipTextWinner,
              ]}
            >
              {opt}
            </Text>
          </View>
        ))}
        {item.options.length > 5 && (
          <View style={styles.optionChip}>
            <Text style={styles.optionChipText}>+{item.options.length - 5}</Text>
          </View>
        )}
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.reuseButton} activeOpacity={0.8} onPress={() => onReuse(item)}>
          <Ionicons name="refresh-outline" size={13} color={theme.colors.primary} />
          <Text style={styles.reuseButtonText}>{t('history.spinAgain')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteButton} activeOpacity={0.8} onPress={() => onDelete(item.id)}>
          <Ionicons name="trash-outline" size={13} color={theme.colors.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const { t } = useTranslation();
  const [wheelItems, setWheelItems] = useState<HistoryItem[]>([]);
  const [aiSessions, setAiSessions] = useState<AIResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeCategory, setActiveCategory] = useState<CategoryKey>('custom');
  const [clearing, setClearing] = useState(false);

  const loadSavedWheel = useWheelDraftStore((state) => state.loadSavedWheel);
  const setOptionsFromAI = useWheelDraftStore((state) => state.setOptionsFromAI);

  const loadData = async () => {
    const [wheels, ai] = await Promise.all([getHistory(), getAIHistory()]);
    setWheelItems(wheels);
    setAiSessions(ai);
  };

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const run = async () => {
        setLoading(true);
        const [wheels, ai] = await Promise.all([getHistory(), getAIHistory()]);
        if (active) {
          setWheelItems(wheels);
          setAiSessions(ai);
          setLoading(false);
        }
      };
      run();
      return () => {
        active = false;
      };
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const onDeleteWheel = (id: string) => {
    Alert.alert(t('history.alerts.deleteEntryTitle'), t('history.alerts.deleteEntryMessage'), [
      { text: t('history.alerts.cancel'), style: 'cancel' },
      {
        text: t('history.alerts.delete'),
        style: 'destructive',
        onPress: async () => {
          await deleteHistoryItem(id);
          await loadData();
        },
      },
    ]);
  };

  const onReuseWheel = (item: HistoryItem) => {
    loadSavedWheel(item.wheelTitle, item.options);
    router.push('/wheel/spin');
  };

  const onCreateWheelFromAI = (item: AIHistoryCard) => {
    setOptionsFromAI(item.title, item.suggestions.map((s) => s.label));
    router.push('/wheel/spin');
  };

  const onClearAll = () => {
    const isAI = activeCategory === 'ai';
    Alert.alert(
      isAI ? t('history.alerts.clearAiTitle') : t('history.alerts.clearAllTitle'),
      t('history.alerts.clearMessage'),
      [
        { text: t('history.alerts.cancel'), style: 'cancel' },
        {
          text: t('history.alerts.clearConfirm'),
          style: 'destructive',
          onPress: async () => {
            setClearing(true);
            try {
              if (isAI) {
                await Promise.all([
                  clearAIHistory(), // AI sessions
                  clearAIWheelSpins(), // AI wheel spins (sourceType === 'ai')
                ]);
              } else {
                await clearHistory();
              }
              await loadData();
            } finally {
              setClearing(false);
            }
          },
        },
      ]
    );
  };

  const wheelCategorized = groupWheelByCategory(wheelItems);
  const aiWheelSpins = wheelItems.filter((w) => w.sourceType === 'ai');

  const counts: Record<CategoryKey, number> = {
    custom: wheelCategorized.custom.length,
    preset: wheelCategorized.preset.length,
    ai: aiSessions.length + aiWheelSpins.length,
  };

  const wheelSections =
    activeCategory === 'custom'
      ? buildWheelSections(wheelCategorized.custom)
      : activeCategory === 'preset'
        ? buildWheelSections(wheelCategorized.preset)
        : [];

  const aiSections = activeCategory === 'ai' ? buildAISections(aiSessions, aiWheelSpins) : [];

  const CATEGORY_KEYS: CategoryKey[] = ['custom', 'preset', 'ai'];
  const isAITab = activeCategory === 'ai';

  return (
    <AppScreen>
      {isAITab ? (
        <SectionList
          sections={aiSections}
          keyExtractor={(item, index) => `${(item as any).id}-${index}`}
          contentContainerStyle={[styles.content, aiSections.length === 0 && styles.emptyContent]}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListHeaderComponent={
            <ListHeader
              categoryKeys={CATEGORY_KEYS}
              activeCategory={activeCategory}
              counts={counts}
              setActiveCategory={setActiveCategory}
              hasItems={counts.ai > 0}
              onClearAll={onClearAll}
              clearing={clearing}
            />
          }
          renderSectionHeader={({ section }) => <TimeGroupHeader title={section.title} />}
          renderItem={({ item }) => {
            if ((item as any).type === 'ai_session') {
              return <AISessionCard item={item as AIHistoryCard} onCreateWheel={onCreateWheelFromAI} />;
            }
            return <AIWheelCard item={item as HistoryItem} onDelete={onDeleteWheel} onReuse={onReuseWheel} />;
          }}
          ListEmptyComponent={
            !loading ? (
              <EmptyState category={activeCategory} />
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>{t('history.loading')}</Text>
              </View>
            )
          }
        />
      ) : (
        <SectionList
          sections={wheelSections}
          keyExtractor={(item, index) => `${item.id}-${index}`}
          contentContainerStyle={[styles.content, wheelSections.length === 0 && styles.emptyContent]}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListHeaderComponent={
            <ListHeader
              categoryKeys={CATEGORY_KEYS}
              activeCategory={activeCategory}
              counts={counts}
              setActiveCategory={setActiveCategory}
              hasItems={activeCategory === 'custom' ? counts.custom > 0 : counts.preset > 0}
              onClearAll={onClearAll}
              clearing={clearing}
            />
          }
          renderSectionHeader={({ section }) => <TimeGroupHeader title={section.title} />}
          renderItem={({ item }) => <WheelCard item={item} onDelete={onDeleteWheel} onReuse={onReuseWheel} />}
          ListEmptyComponent={
            !loading ? (
              <EmptyState category={activeCategory} />
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>{t('history.loading')}</Text>
              </View>
            )
          }
        />
      )}
    </AppScreen>
  );
}

function ListHeader({
  categoryKeys,
  activeCategory,
  counts,
  setActiveCategory,
  hasItems,
  onClearAll,
  clearing,
}: {
  categoryKeys: CategoryKey[];
  activeCategory: CategoryKey;
  counts: Record<CategoryKey, number>;
  setActiveCategory: (k: CategoryKey) => void;
  hasItems: boolean;
  onClearAll: () => void;
  clearing: boolean;
}) {
  const { t } = useTranslation();
  return (
    <View>
      <SectionHeader
        eyebrow={t('history.eyebrow')}
        title={t('history.title')}
        subtitle={t('history.subtitle')}
      />
      <View style={styles.tabRow}>
        {categoryKeys.map((key) => (
          <CategoryTab
            key={key}
            categoryKey={key}
            active={activeCategory === key}
            count={counts[key]}
            onPress={() => setActiveCategory(key)}
          />
        ))}
      </View>
      {hasItems && (
        <AppButton
          title={t('history.clear')}
          variant="secondary"
          onPress={onClearAll}
          loading={clearing}
          style={styles.clearButton}
        />
      )}
    </View>
  );
}

function EmptyState({ category }: { category: CategoryKey }) {
  const { t } = useTranslation();
  return (
    <View style={styles.emptyCard}>
      <View style={styles.emptyIconWrap}>
        <Ionicons name={CATEGORY_CONFIG[category].icon} size={26} color={CATEGORY_CONFIG[category].color} />
      </View>
      <Text style={styles.emptyTitle}>{t(`history.empty.titles.${category}`)}</Text>
      <Text style={styles.emptyText}>
        {category === 'ai' ? t('history.empty.aiText') : t('history.empty.defaultText')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    // Home/Discover ile aynı hiza için: md -> xl
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
  },
  emptyContent: {
    flexGrow: 1,
  },
  tabRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    flexWrap: 'wrap',
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  tabActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  tabLabel: {
    color: theme.colors.text,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  tabLabelActive: {
    color: theme.colors.white,
  },
  tabBadge: {
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 99,
    paddingHorizontal: 6,
    paddingVertical: 1,
    minWidth: 20,
    alignItems: 'center',
  },
  tabBadgeActive: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  tabBadgeText: {
    color: theme.colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
  },
  tabBadgeTextActive: {
    color: theme.colors.white,
  },
  clearButton: {
    marginBottom: theme.spacing.md,
  },
  timeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  timeHeaderLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  timeHeaderText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.sm,
    ...theme.shadow.card,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  sourceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  sourceChipText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  cardTime: {
    color: theme.colors.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  cardTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginBottom: theme.spacing.xs,
  },
  promptText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontStyle: 'italic',
    lineHeight: 18,
    marginBottom: theme.spacing.sm,
  },
  winnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: theme.spacing.sm,
  },
  winnerText: {
    color: theme.colors.primary,
    fontSize: theme.typography.body,
    fontWeight: '700',
  },
  optionChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: theme.spacing.md,
  },
  optionChip: {
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  optionChipWinner: {
    backgroundColor: 'rgba(91,124,255,0.14)',
    borderColor: 'rgba(91,124,255,0.32)',
  },
  optionChipText: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  optionChipTextWinner: {
    color: theme.colors.primary,
    fontWeight: '800',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  reuseButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: theme.radius.pill,
    backgroundColor: 'rgba(91,124,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(91,124,255,0.22)',
  },
  reuseButtonText: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(239,68,68,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.18)',
  },
  emptyCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xxl,
  },
  emptyIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  emptyTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginBottom: theme.spacing.xs,
    textAlign: 'center',
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    textAlign: 'center',
    lineHeight: 22,
  },
});