import { Platform } from 'react-native';

export const Colors = {
  background: '#F6F8F5',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF3EF',
  surfaceTint: '#F0F7F3',
  ink: '#14231B',
  inkSoft: '#415148',
  muted: '#718078',
  border: '#E1E9E3',
  borderStrong: '#CEDBD2',
  green: '#258B60',
  greenDark: '#0E6044',
  greenSoft: '#DFF3E8',
  mint: '#72D6A7',
  mintSoft: '#E9F8F0',
  lime: '#C8EF79',
  limeSoft: '#F0F8DE',
  navy: '#153D30',
  navySoft: '#DDEAE4',
  amber: '#E8A53B',
  amberSoft: '#FFF2D9',
  blue: '#4A84C6',
  blueSoft: '#E9F2FC',
  red: '#D56558',
  redSoft: '#FCEAE7',
  purple: '#7367C7',
  purpleSoft: '#EFEDFA',
  white: '#FFFFFF',
  black: '#0B110E',
  overlay: 'rgba(13, 31, 23, 0.48)',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radius = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 30,
  full: 999,
} as const;

export const Shadow = Platform.select({
  ios: {
    shadowColor: '#17342A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.07,
    shadowRadius: 24,
  },
  android: {
    elevation: 2,
  },
  default: {},
});

export const Typography = {
  hero: { fontSize: 32, lineHeight: 38, fontWeight: '800' as const },
  h1: { fontSize: 27, lineHeight: 33, fontWeight: '800' as const },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: '800' as const },
  h3: { fontSize: 17, lineHeight: 22, fontWeight: '700' as const },
  body: { fontSize: 15, lineHeight: 23, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, lineHeight: 23, fontWeight: '700' as const },
  small: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '700' as const },
} as const;
