import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import type { IconName } from '@/components/ui';
import { Colors, Radius, Shadow } from '@/constants/theme';
import { AdminWorkflowProvider } from '@/context/AdminWorkflowContext';
import { useApp } from '@/context/AppContext';

const icons: Record<string, { active: IconName; inactive: IconName }> = {
  index: { active: 'grid', inactive: 'grid-outline' },
  bins: { active: 'map', inactive: 'map-outline' },
  operations: { active: 'construct', inactive: 'construct-outline' },
  profile: { active: 'person-circle', inactive: 'person-circle-outline' },
};

export default function AdminLayout() {
  const { authUser, hydrated } = useApp();

  if (!hydrated) return <View style={styles.loading}><ActivityIndicator color={Colors.blue} /></View>;
  if (!authUser || authUser.role !== 'admin') return <Redirect href="/" />;

  return (
    <AdminWorkflowProvider>
      <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: Colors.blue,
        tabBarInactiveTintColor: Colors.muted,
        tabBarLabelStyle: styles.label,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.item,
        tabBarIcon: ({ focused, color, size }) => {
          const pair = icons[route.name] ?? icons.index!;
          return (
            <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
              <Ionicons name={focused ? pair.active : pair.inactive} size={size} color={color} />
            </View>
          );
        },
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Kontrol' }} />
      <Tabs.Screen name="bins" options={{ title: 'Kutular' }} />
      <Tabs.Screen name="operations" options={{ title: 'Operasyon' }} />
      <Tabs.Screen name="profile" options={{ title: 'Hesap' }} />
      <Tabs.Screen name="photo-verifications" options={{ href: null }} />
      <Tabs.Screen name="maintenance" options={{ href: null }} />
      <Tabs.Screen name="daily-report" options={{ href: null }} />
      </Tabs>
    </AdminWorkflowProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  tabBar: { position: 'absolute', left: 12, right: 12, bottom: Platform.OS === 'ios' ? 10 : 12, height: Platform.OS === 'ios' ? 80 : 72, paddingTop: 7, paddingBottom: Platform.OS === 'ios' ? 18 : 8, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, borderTopWidth: 1, borderRadius: Radius.xl, ...Shadow },
  item: { paddingTop: 2 },
  label: { fontSize: 10, lineHeight: 13, fontWeight: '700', marginTop: 1 },
  iconWrap: { width: 38, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  iconWrapActive: { backgroundColor: Colors.blueSoft },
});
