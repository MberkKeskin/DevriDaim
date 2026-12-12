import { type Href, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { useApp } from '@/context/AppContext';
import { roleRoutes } from '@/data/auth';

const citizenRoots = new Set([
  '(tabs)',
  'chat',
  'carbon',
  'wallet',
  'scan-result',
  'live-detection',
  'tracking',
  'reward',
  'levels',
]);

export function AuthRouteGuard() {
  const { authUser, hydrated } = useApp();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!hydrated) return;
    const root = segments[0];
    if (!root) return;

    if (!authUser) {
      if (root !== 'login') router.replace('/login');
      return;
    }

    if (root === 'login') return;
    const allowed =
      authUser.role === 'citizen'
        ? citizenRoots.has(root)
        : authUser.role === 'admin'
          ? root === '(admin)'
          : root === '(organization)';

    if (!allowed) router.replace(roleRoutes[authUser.role] as Href);
  }, [authUser, hydrated, router, segments]);

  return null;
}
