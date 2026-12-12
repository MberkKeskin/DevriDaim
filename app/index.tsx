import { Redirect, type Href } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { roleRoutes } from '@/data/auth';

export default function Index() {
  const { authUser, hydrated } = useApp();

  if (!hydrated) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.green} />
      </View>
    );
  }

  if (!authUser) return <Redirect href="/login" />;
  return <Redirect href={roleRoutes[authUser.role] as Href} />;
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
});
