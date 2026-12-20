import React, { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import AppScreen from '@/components/layout/AppScreen';
import AppButton from '@/components/ui/AppButton';
import SectionHeader from '@/components/ui/SectionHeader';
import { theme } from '@/theme';
import type { SavedWheel } from '@/modules/saved-wheels/types';
import {
  clearSavedWheels,
  deleteSavedWheel,
  getSavedWheels,
} from '@/services/storage/savedWheelsStorage';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString('en-US', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function SavedWheelsScreen() {
  const [items, setItems] = useState<SavedWheel[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [clearing, setClearing] = useState(false);

  const loadSavedWheel = useWheelDraftStore((state) => state.loadSavedWheel);

  const loadItems = async () => {
    const data = await getSavedWheels();
    setItems(data);
  };

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const run = async () => {
        setLoading(true);
        const data = await getSavedWheels();

        if (active) {
          setItems(data);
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
    await loadItems();
    setRefreshing(false);
  };

  const onDelete = (item: SavedWheel) => {
    Alert.alert(
      'Delete saved wheel',
      `Remove "${item.title}" from your saved wheels?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteSavedWheel(item.id);
            await loadItems();
          },
        },
      ]
    );
  };

  const onClearAll = () => {
    Alert.alert(
      'Clear saved wheels',
      'Remove all saved wheels? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            setClearing(true);
            await clearSavedWheels();
            await loadItems();
            setClearing(false);
          },
        },
      ]
    );
  };

  return (
    <AppScreen>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.content,
          items.length === 0 && styles.emptyContent,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListHeaderComponent={
          <View>
            <View style={styles.backRowWrap}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => router.back()}
                style={styles.backRow}
              >
                <Ionicons
                  name="chevron-back"
                  size={18}
                  color={theme.colors.textMuted}
                />
                <Text style={styles.backText}>Back</Text>
              </TouchableOpacity>
            </View>

            <SectionHeader
              eyebrow="SAVED WHEELS"
              title="Manage your saved wheels"
              subtitle="Reuse, review, or remove the wheels you saved earlier."
            />

            {items.length > 0 ? (
              <AppButton
                title="Clear All Saved Wheels"
                variant="secondary"
                onPress={onClearAll}
                loading={clearing}
                style={styles.clearButton}
              />
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.left}>
                <View style={styles.iconWrap}>
                  <Ionicons
                    name="bookmark-outline"
                    size={20}
                    color={theme.colors.primary}
                  />
                </View>

                <View style={styles.textWrap}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardMeta}>
                    {item.options.length} options • {formatDate(item.createdAt)}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => onDelete(item)}
                style={styles.deleteBtn}
              >
                <Ionicons
                  name="trash-outline"
                  size={18}
                  color={theme.colors.danger}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.chips}>
              {item.options.slice(0, 5).map((option) => (
                <View key={option} style={styles.chip}>
                  <Text style={styles.chipText}>{option}</Text>
                </View>
              ))}
              {item.options.length > 5 ? (
                <View style={styles.chip}>
                  <Text style={styles.chipText}>+{item.options.length - 5}</Text>
                </View>
              ) : null}
            </View>

            <AppButton
              title="Open and Spin"
              onPress={() => {
                loadSavedWheel(item.title, item.options);
                router.push('/wheel/spin');
              }}
              style={{ marginTop: theme.spacing.md }}
            />
          </View>
        )}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No saved wheels yet</Text>
              <Text style={styles.emptyText}>
                Save a custom wheel from the create screen and it will appear
                here for reuse.
              </Text>
              <AppButton
                title="Create a Wheel"
                onPress={() => router.push('/wheel/create')}
                style={{ marginTop: theme.spacing.md }}
              />
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>Loading saved wheels...</Text>
            </View>
          )
        }
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  emptyContent: {
    flexGrow: 1,
  },
  backRowWrap: {
    marginBottom: theme.spacing.sm,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  backText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    marginLeft: 4,
  },
  clearButton: {
    marginBottom: theme.spacing.lg,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
    ...theme.shadow.card,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconWrap: {
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: 'rgba(91,124,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  textWrap: {
    flex: 1,
  },
  cardTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardMeta: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 999,
    backgroundColor: 'rgba(239,68,68,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: theme.spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  chip: {
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  chipText: {
    color: theme.colors.text,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    justifyContent: 'center',
  },
  emptyTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    lineHeight: 22,
    textAlign: 'center',
  },
});