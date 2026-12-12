import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { IconName } from '@/components/ui';
import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';
import type { ActivityEvent, ActivityKind } from '@/types';

type ActivityMeta = {
  icon: IconName;
  color: string;
  softColor: string;
  label: string;
};

const activityMeta: Record<ActivityKind, ActivityMeta> = {
  waste_identified: {
    icon: 'camera-outline',
    color: Colors.blue,
    softColor: Colors.blueSoft,
    label: 'Tanıma',
  },
  waste_prepared: {
    icon: 'sparkles-outline',
    color: Colors.amber,
    softColor: Colors.amberSoft,
    label: 'Hazırlama',
  },
  waste_delivered: {
    icon: 'location-outline',
    color: Colors.purple,
    softColor: Colors.purpleSoft,
    label: 'Teslim',
  },
  waste_verified: {
    icon: 'checkmark-circle-outline',
    color: Colors.green,
    softColor: Colors.greenSoft,
    label: 'Doğrulama',
  },
  mission_completed: {
    icon: 'trophy-outline',
    color: Colors.amber,
    softColor: Colors.amberSoft,
    label: 'Görev',
  },
  reward_claimed: {
    icon: 'gift-outline',
    color: Colors.purple,
    softColor: Colors.purpleSoft,
    label: 'Ödül',
  },
  catalog_reward_redeemed: {
    icon: 'ticket-outline',
    color: Colors.green,
    softColor: Colors.greenSoft,
    label: 'Ödül kullanımı',
  },
};

const weekDays = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const dateKey = (date: Date) => {
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

const dateFromKey = (key: string) => {
  const [year = 0, month = 1, day = 1] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
};

const monthLabel = (date: Date) => {
  const label = date.toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
  return label.charAt(0).toLocaleUpperCase('tr-TR') + label.slice(1);
};

export function ActivityCalendarModal({
  visible,
  onClose,
  activities,
  streak,
}: {
  visible: boolean;
  onClose: () => void;
  activities: ActivityEvent[];
  streak: number;
}) {
  const today = useMemo(() => new Date(), []);
  const [displayedMonth, setDisplayedMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedKey, setSelectedKey] = useState(() => dateKey(today));

  useEffect(() => {
    if (!visible) return;
    const current = new Date();
    setDisplayedMonth(new Date(current.getFullYear(), current.getMonth(), 1));
    setSelectedKey(dateKey(current));
  }, [visible]);

  const activitiesByDate = useMemo(() => {
    const grouped = new Map<string, ActivityEvent[]>();
    activities.forEach((activity) => {
      const key = dateKey(new Date(activity.occurredAt));
      grouped.set(key, [...(grouped.get(key) ?? []), activity]);
    });
    grouped.forEach((items) =>
      items.sort(
        (first, second) =>
          new Date(second.occurredAt).getTime() - new Date(first.occurredAt).getTime(),
      ),
    );
    return grouped;
  }, [activities]);

  const calendarDays = useMemo(() => {
    const year = displayedMonth.getFullYear();
    const month = displayedMonth.getMonth();
    const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    return Array.from({ length: 42 }, (_, index) => {
      const day = index - firstDayOffset + 1;
      return day < 1 || day > daysInMonth ? null : new Date(year, month, day, 12);
    });
  }, [displayedMonth]);

  const selectedActivities = activitiesByDate.get(selectedKey) ?? [];
  const selectedDate = dateFromKey(selectedKey);
  const todayKey = dateKey(today);

  const changeMonth = (offset: number) => {
    const next = new Date(
      displayedMonth.getFullYear(),
      displayedMonth.getMonth() + offset,
      1,
    );
    setDisplayedMonth(next);

    const firstActivity = activities.find((activity) => {
      const date = new Date(activity.occurredAt);
      return date.getFullYear() === next.getFullYear() && date.getMonth() === next.getMonth();
    });
    setSelectedKey(firstActivity ? dateKey(new Date(firstActivity.occurredAt)) : dateKey(next));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Aktivite takvimini kapat"
          style={styles.backdrop}
          onPress={onClose}
        />
        <SafeAreaView edges={['bottom']} style={styles.safeSheet}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleRow}>
                <View style={styles.titleIcon}>
                  <Ionicons name="calendar" size={22} color={Colors.greenDark} />
                </View>
                <View style={styles.sheetTitleCopy}>
                  <Text style={styles.sheetTitle}>Aktivite takvimi</Text>
                  <Text style={styles.sheetSubtitle}>{streak} günlük serin • aylık görünüm</Text>
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Takvimi kapat"
                hitSlop={8}
                onPress={onClose}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={22} color={Colors.ink} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetContent}
            >
              <View style={styles.monthHeader}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Önceki ay"
                  onPress={() => changeMonth(-1)}
                  style={styles.monthButton}
                >
                  <Ionicons name="chevron-back" size={20} color={Colors.ink} />
                </Pressable>
                <Text style={styles.monthTitle}>{monthLabel(displayedMonth)}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Sonraki ay"
                  onPress={() => changeMonth(1)}
                  style={styles.monthButton}
                >
                  <Ionicons name="chevron-forward" size={20} color={Colors.ink} />
                </Pressable>
              </View>

              <View style={styles.weekHeader}>
                {weekDays.map((day) => (
                  <Text key={day} style={styles.weekDay}>{day}</Text>
                ))}
              </View>

              <View style={styles.calendarGrid}>
                {calendarDays.map((date, index) => {
                  if (!date) return <View key={`empty-${index}`} style={styles.dayCellWrap} />;
                  const key = dateKey(date);
                  const dayActivities = activitiesByDate.get(key) ?? [];
                  const selected = key === selectedKey;
                  const isToday = key === todayKey;

                  return (
                    <View key={key} style={styles.dayCellWrap}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${date.getDate()} ${monthLabel(displayedMonth)}, ${dayActivities.length} aktivite`}
                        onPress={() => setSelectedKey(key)}
                        style={({ pressed }) => [
                          styles.dayCell,
                          dayActivities.length > 0 && styles.activeDayCell,
                          isToday && styles.todayCell,
                          selected && styles.selectedDayCell,
                          pressed && styles.dayCellPressed,
                        ]}
                      >
                        <Text style={[styles.dayNumber, selected && styles.selectedDayText]}>
                          {date.getDate()}
                        </Text>
                        <View style={styles.activityIcons}>
                          {dayActivities.slice(0, 2).map((activity) => {
                            const meta = activityMeta[activity.kind];
                            return (
                              <View
                                key={activity.id}
                                style={[
                                  styles.dayActivityIcon,
                                  { backgroundColor: selected ? Colors.white : meta.softColor },
                                ]}
                              >
                                <Ionicons name={meta.icon} size={10} color={meta.color} />
                              </View>
                            );
                          })}
                          {dayActivities.length > 2 && (
                            <Text style={[styles.moreCount, selected && styles.selectedDayText]}>
                              +{dayActivities.length - 2}
                            </Text>
                          )}
                        </View>
                      </Pressable>
                    </View>
                  );
                })}
              </View>

              <View style={styles.legend}>
                {(['waste_identified', 'waste_delivered', 'waste_verified', 'mission_completed'] as const).map(
                  (kind) => {
                    const meta = activityMeta[kind];
                    return (
                      <View key={kind} style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: meta.color }]} />
                        <Text style={styles.legendLabel}>{meta.label}</Text>
                      </View>
                    );
                  },
                )}
              </View>

              <View style={styles.activitySection}>
                <View style={styles.selectedDateHeader}>
                  <Text style={styles.selectedDateTitle}>
                    {selectedDate.toLocaleDateString('tr-TR', {
                      day: 'numeric',
                      month: 'long',
                      weekday: 'long',
                    })}
                  </Text>
                  <Text style={styles.activityCount}>{selectedActivities.length} aktivite</Text>
                </View>

                {selectedActivities.length > 0 ? (
                  selectedActivities.map((activity) => (
                    <ActivityRow key={activity.id} activity={activity} />
                  ))
                ) : (
                  <View style={styles.emptyState}>
                    <Ionicons name="leaf-outline" size={24} color={Colors.muted} />
                    <View style={styles.emptyCopy}>
                      <Text style={styles.emptyTitle}>Bu gün için kayıt yok</Text>
                      <Text style={styles.emptyText}>Yeni bir sürdürülebilir adım attığında burada görünecek.</Text>
                    </View>
                  </View>
                )}
              </View>
            </ScrollView>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function ActivityRow({ activity }: { activity: ActivityEvent }) {
  const meta = activityMeta[activity.kind];
  return (
    <View style={styles.activityRow}>
      <View style={[styles.activityIcon, { backgroundColor: meta.softColor }]}>
        <Ionicons name={meta.icon} size={20} color={meta.color} />
      </View>
      <View style={styles.activityCopy}>
        <Text style={styles.activityTitle}>{activity.title}</Text>
        {!!activity.detail && <Text style={styles.activityDetail}>{activity.detail}</Text>}
        <Text style={styles.activityTime}>
          {new Date(activity.occurredAt).toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </View>
      {!!activity.points && (
        <View style={styles.pointsBadge}>
          <Text style={styles.pointsText}>+{activity.points}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: Colors.overlay },
  safeSheet: { maxHeight: '93%' },
  sheet: {
    maxHeight: '100%',
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    backgroundColor: Colors.background,
    paddingTop: Spacing.sm,
    ...Shadow,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: Spacing.sm,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.md,
  },
  sheetTitleRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  titleIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: Colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  sheetTitleCopy: { flex: 1, gap: 1 },
  sheetTitle: { ...Typography.h3, color: Colors.ink },
  sheetSubtitle: { ...Typography.small, color: Colors.muted },
  closeButton: { width: 38, height: 38, borderRadius: 13, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  sheetContent: { paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xxl, gap: Spacing.md },
  monthHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthButton: { width: 38, height: 38, borderRadius: 13, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  monthTitle: { ...Typography.h3, color: Colors.ink },
  weekHeader: { flexDirection: 'row', paddingHorizontal: 2 },
  weekDay: { width: '14.2857%', textAlign: 'center', fontSize: 10, fontWeight: '800', color: Colors.muted },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCellWrap: { width: '14.2857%', padding: 2 },
  dayCell: { height: 49, borderRadius: 13, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent', gap: 3 },
  activeDayCell: { backgroundColor: Colors.greenSoft },
  todayCell: { borderColor: Colors.green },
  selectedDayCell: { backgroundColor: Colors.navy, borderColor: Colors.navy },
  dayCellPressed: { opacity: 0.75 },
  dayNumber: { fontSize: 12, lineHeight: 15, fontWeight: '800', color: Colors.inkSoft },
  selectedDayText: { color: Colors.white },
  activityIcons: { minHeight: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2 },
  dayActivityIcon: { width: 16, height: 16, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  moreCount: { fontSize: 8, fontWeight: '800', color: Colors.muted },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, paddingHorizontal: Spacing.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendLabel: { fontSize: 10, color: Colors.muted, fontWeight: '700' },
  activitySection: { gap: Spacing.sm, marginTop: Spacing.xs },
  selectedDateHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  selectedDateTitle: { ...Typography.h3, color: Colors.ink, flex: 1 },
  activityCount: { ...Typography.label, color: Colors.greenDark, backgroundColor: Colors.greenSoft, paddingHorizontal: 9, paddingVertical: 5, borderRadius: Radius.full },
  activityRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md, padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  activityIcon: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  activityCopy: { flex: 1, gap: 2 },
  activityTitle: { ...Typography.bodyStrong, color: Colors.ink },
  activityDetail: { ...Typography.small, color: Colors.muted },
  activityTime: { fontSize: 10, lineHeight: 14, color: Colors.muted, fontWeight: '700' },
  pointsBadge: { borderRadius: Radius.full, backgroundColor: Colors.limeSoft, paddingHorizontal: 8, paddingVertical: 5 },
  pointsText: { ...Typography.label, color: Colors.greenDark },
  emptyState: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.lg, borderRadius: Radius.md, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  emptyCopy: { flex: 1, gap: 2 },
  emptyTitle: { ...Typography.bodyStrong, color: Colors.ink },
  emptyText: { ...Typography.small, color: Colors.muted },
});
