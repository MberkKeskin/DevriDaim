import type { PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { Colors, Radius, Shadow, Spacing, Typography } from '@/constants/theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

type AppScreenProps = PropsWithChildren<{
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  edges?: Edge[];
}>;

export function AppScreen({
  children,
  scroll = true,
  style,
  contentStyle,
  edges = ['top'],
}: AppScreenProps) {
  return (
    <SafeAreaView edges={edges} style={[styles.safeArea, style]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.screenContent, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.screenContent, styles.flex, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.brandRow}>
      <View style={[styles.brandIcon, compact && styles.brandIconCompact]}>
        <Ionicons name="sync" size={compact ? 18 : 22} color={Colors.navy} />
      </View>
      {!compact && (
        <View>
          <Text style={styles.brandName}>DevriDaim</Text>
          <Text style={styles.brandCaption}>ATIKTAN ALIŞKANLIĞA</Text>
        </View>
      )}
    </View>
  );
}

export function AppHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={styles.headerCopy}>
        <Text style={styles.headerTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.headerSubtitle}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

export function Card({
  children,
  style,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {!!action && (
        <Pressable hitSlop={8} onPress={onAction}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Pill({
  label,
  icon,
  color = Colors.green,
  backgroundColor = Colors.greenSoft,
}: {
  label: string;
  icon?: IconName;
  color?: string;
  backgroundColor?: string;
}) {
  return (
    <View style={[styles.pill, { backgroundColor }]}>
      {icon && <Ionicons name={icon} size={14} color={color} />}
      <Text style={[styles.pillText, { color }]}>{label}</Text>
    </View>
  );
}

export function ProgressBar({
  value,
  color = Colors.green,
  trackColor = Colors.surfaceMuted,
  height = 8,
}: {
  value: number;
  color?: string;
  trackColor?: string;
  height?: number;
}) {
  const normalized = Math.max(0, Math.min(1, value));
  return (
    <View style={[styles.progressTrack, { backgroundColor: trackColor, height }]}>
      <View
        style={[
          styles.progressFill,
          { backgroundColor: color, height, width: `${normalized * 100}%` },
        ]}
      />
    </View>
  );
}

export function ActionButton({
  label,
  onPress,
  icon,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}: {
  label: string;
  onPress?: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = buttonPalettes[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: palette.background, borderColor: palette.border },
        pressed && !isDisabled && styles.buttonPressed,
        isDisabled && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.foreground} />
      ) : (
        <>
          {icon && <Ionicons name={icon} size={19} color={palette.foreground} />}
          <Text style={[styles.buttonText, { color: palette.foreground }]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  backgroundColor = Colors.surface,
  color = Colors.ink,
}: {
  icon: IconName;
  onPress?: () => void;
  label: string;
  backgroundColor?: string;
  color?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { backgroundColor },
        pressed && styles.buttonPressed,
      ]}
    >
      <Ionicons name={icon} size={22} color={color} />
    </Pressable>
  );
}

export function StatTile({
  icon,
  value,
  label,
  color,
  softColor,
}: {
  icon: IconName;
  value: string;
  label: string;
  color: string;
  softColor: string;
}) {
  return (
    <Card style={styles.statTile}>
      <View style={[styles.statIcon, { backgroundColor: softColor }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Card>
  );
}

const buttonPalettes = {
  primary: {
    background: Colors.navy,
    foreground: Colors.white,
    border: Colors.navy,
  },
  secondary: {
    background: Colors.greenSoft,
    foreground: Colors.greenDark,
    border: Colors.greenSoft,
  },
  ghost: {
    background: Colors.surface,
    foreground: Colors.ink,
    border: Colors.border,
  },
  danger: {
    background: Colors.redSoft,
    foreground: Colors.red,
    border: Colors.redSoft,
  },
} as const;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  flex: { flex: 1 },
  screenContent: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: Spacing.lg,
    paddingBottom: 124,
    gap: Spacing.xl,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  brandIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: Colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#B5DB68',
  },
  brandIconCompact: {
    width: 34,
    height: 34,
    borderRadius: 12,
  },
  brandName: {
    color: Colors.ink,
    fontSize: 19,
    lineHeight: 21,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  brandCaption: {
    color: Colors.muted,
    fontSize: 8,
    lineHeight: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    minHeight: 54,
  },
  headerCopy: { flex: 1, gap: 3 },
  headerTitle: { ...Typography.h1, color: Colors.ink, letterSpacing: -0.65 },
  headerSubtitle: { ...Typography.small, color: Colors.muted, maxWidth: 430 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    ...Shadow,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { ...Typography.h2, color: Colors.ink, letterSpacing: -0.3 },
  sectionAction: { ...Typography.small, color: Colors.greenDark, fontWeight: '700' },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pillText: { ...Typography.label },
  progressTrack: {
    width: '100%',
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  progressFill: { borderRadius: Radius.full },
  button: {
    minHeight: 54,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  buttonPressed: { transform: [{ scale: 0.98 }], opacity: 0.9 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { ...Typography.bodyStrong },
  iconButton: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statTile: {
    flex: 1,
    minHeight: 126,
    justifyContent: 'space-between',
    padding: 14,
  },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: { ...Typography.h2, color: Colors.ink },
  statLabel: { fontSize: 12, lineHeight: 17, color: Colors.muted, fontWeight: '600' },
});
