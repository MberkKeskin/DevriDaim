import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import type { IconName } from '@/components/ui';
import { Colors, Radius, Shadow } from '@/constants/theme';
import { useApp } from '@/context/AppContext';

const defaultIcons: { active: IconName; inactive: IconName } = {
  active: 'home',
  inactive: 'home-outline',
};

const icons: Record<string, { active: IconName; inactive: IconName }> = {
  index: defaultIcons,
  points: { active: 'map', inactive: 'map-outline' },
  scan: { active: 'scan', inactive: 'scan-outline' },
  missions: { active: 'trophy', inactive: 'trophy-outline' },
  profile: { active: 'person', inactive: 'person-outline' },
};

export default function TabsLayout() {
  const { authUser, hydrated } = useApp();

  if (!hydrated) {
    return <View style={styles.loading}><ActivityIndicator color={Colors.green} /></View>;
  }
  if (!authUser || authUser.role !== 'citizen') return <Redirect href="/" />;

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: Colors.greenDark,
        tabBarInactiveTintColor: Colors.muted,
        tabBarLabelStyle: styles.label,
        tabBarStyle: styles.tabBar,
        tabBarItemStyle: styles.item,
        tabBarIcon: ({ focused, color, size }) => {
          const pair = icons[route.name] ?? defaultIcons;
          const icon = focused ? pair.active : pair.inactive;
          if (route.name === 'scan') {
            return (
              <View style={styles.scanButton}>
                <Ionicons name={icon} size={27} color={Colors.white} />
              </View>
            );
          }
          return (
            <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
              <Ionicons name={icon} size={size} color={color} />
            </View>
          );
        },
      })}
    >
      <Tabs.Screen name="index" options={{ title: 'Ana Sayfa' }} />
      <Tabs.Screen name="points" options={{ title: 'Noktalar' }} />
      <Tabs.Screen name="scan" options={{ title: 'Tanı' }} />
      <Tabs.Screen name="missions" options={{ title: 'Görevler' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  tabBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: Platform.OS === 'ios' ? 10 : 12,
    height: Platform.OS === 'ios' ? 80 : 72,
    paddingTop: 7,
    paddingBottom: Platform.OS === 'ios' ? 18 : 8,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.xl,
    ...Shadow,
  },
  item: { paddingTop: 2 },
  label: { fontSize: 10, lineHeight: 13, fontWeight: '700', marginTop: 1 },
  iconWrap: {
    width: 38,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: { backgroundColor: Colors.greenSoft },
  scanButton: {
    width: 54,
    height: 54,
    marginTop: -20,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.navy,
    borderWidth: 5,
    borderColor: Colors.surface,
    ...Shadow,
  },
});
