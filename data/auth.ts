import type { AuthUser, UserRole } from '@/types';

export type DemoAccount = AuthUser & {
  password: string;
  label: string;
  description: string;
};

export const roleLabels: Record<UserRole, string> = {
  citizen: 'Bireysel kullanıcı',
  admin: 'Sistem yöneticisi',
  organization: 'Belediye / firma',
};

export const roleRoutes: Record<UserRole, string> = {
  citizen: '/(tabs)',
  admin: '/(admin)',
  organization: '/(organization)',
};

export const demoAccounts: DemoAccount[] = [
  {
    id: 'user-mustafa',
    name: 'Mustafa Berk Keskin',
    email: 'kullanici@devridaim.app',
    password: '123456',
    role: 'citizen',
    label: 'Kullanıcı hesabı',
    description: 'Görevler, atık tanıma, süreç takibi ve ödüller',
  },
  {
    id: 'admin-ankara',
    name: 'Saha Yöneticisi',
    email: 'admin@devridaim.app',
    password: '123456',
    role: 'admin',
    organization: 'Devridaim Operasyon',
    region: 'Ankara pilot bölgesi',
    label: 'Admin hesabı',
    description: 'Toplama noktası, doluluk ve saha operasyonu yönetimi',
  },
  {
    id: 'organization-cankaya',
    name: 'Çevre Yönetimi Ekibi',
    email: 'belediye@devridaim.app',
    password: '123456',
    role: 'organization',
    organization: 'Çankaya Belediyesi',
    region: 'Çankaya',
    label: 'Belediye / firma hesabı',
    description: 'Bölgesel analiz, enerji, malzeme ve rota planlama',
  },
];

export const normalizeEmail = (email: string) => email.trim().toLocaleLowerCase('tr-TR');

export function authenticateDemoAccount(email: string, password: string) {
  const normalizedEmail = normalizeEmail(email);
  return demoAccounts.find(
    (account) => account.email === normalizedEmail && account.password === password,
  );
}
