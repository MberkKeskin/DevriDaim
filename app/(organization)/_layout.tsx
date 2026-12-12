import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import type { IconName } from '@/components/ui';
import { Colors, Radius, Shadow } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

const icons: Record<string, { active: IconName; inactive: IconName }> = {
  index: { active: 'analytics', inactive: 'analytics-outline' },
  materials: { active: 'pie-chart', inactive: 'pie-chart-outline' },
  operations: { active: 'map', inactive: 'map-outline' },
  profile: { active: 'business', inactive: 'business-outline' },
};

export default function OrganizationLayout() {
  const { authUser, hydrated } = useApp();
  if (!hydrated) return <View style={styles.loading}><ActivityIndicator color={Colors.purple} /></View>;
  if (!authUser || authUser.role !== 'organization') return <Redirect href="/" />;

  return <Tabs screenOptions={({ route }) => ({ headerShown: false, tabBarHideOnKeyboard: true, tabBarActiveTintColor: Colors.purple, tabBarInactiveTintColor: Colors.muted, tabBarLabelStyle: styles.label, tabBarStyle: styles.tabBar, tabBarItemStyle: styles.item, tabBarIcon: ({ focused, color, size }) => { const pair = icons[route.name] ?? icons.index!; return <View style={[styles.iconWrap, focused && styles.iconWrapActive]}><Ionicons name={focused ? pair.active : pair.inactive} size={size} color={color} /></View>; } })}>
    <Tabs.Screen name="index" options={{ title: 'Analiz' }} />
    <Tabs.Screen name="materials" options={{ title: 'Malzeme' }} />
    <Tabs.Screen name="operations" options={{ title: 'Planlama' }} />
    <Tabs.Screen name="profile" options={{ title: 'Kurum' }} />
  </Tabs>;
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  tabBar: { position: 'absolute', left: 12, right: 12, bottom: Platform.OS === 'ios' ? 10 : 12, height: Platform.OS === 'ios' ? 80 : 72, paddingTop: 7, paddingBottom: Platform.OS === 'ios' ? 18 : 8, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderTopWidth: 1, borderRadius: Radius.xl, ...Shadow },
  item: { paddingTop: 2 },
  label: { fontSize: 10, lineHeight: 13, fontWeight: '700', marginTop: 1 },
  iconWrap: { width: 38, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  iconWrapActive: { backgroundColor: Colors.purpleSoft },
});
