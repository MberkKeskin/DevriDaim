import { Colors } from '@/constants/theme';
import type { LevelDefinition } from '@/types';

export const levels: LevelDefinition[] = [
  {
    level: 1,
    name: 'Döngü Başlangıcı',
    minimumExperience: 0,
    icon: 'sparkles-outline',
    color: Colors.muted,
    softColor: Colors.surfaceMuted,
    benefit: 'Atık tanıma ve temel görevler açılır.',
  },
  {
    level: 2,
    name: 'Ayrıştırma Kaşifi',
    minimumExperience: 250,
    icon: 'search-outline',
    color: Colors.blue,
    softColor: Colors.blueSoft,
    benefit: 'Haftalık ayrıştırma görevleri açılır.',
  },
  {
    level: 3,
    name: 'Yeşil Adımcı',
    minimumExperience: 600,
    icon: 'footsteps-outline',
    color: Colors.green,
    softColor: Colors.greenSoft,
    benefit: 'Seri bonusları ve yeni rozetler açılır.',
  },
  {
    level: 4,
    name: 'Döngü Koruyucusu',
    minimumExperience: 1000,
    icon: 'shield-checkmark-outline',
    color: Colors.greenDark,
    softColor: Colors.greenSoft,
    benefit: 'Karbon etki özeti ve gelişmiş görevler açılır.',
  },
  {
    level: 5,
    name: 'Etki Öncüsü',
    minimumExperience: 1600,
    icon: 'leaf-outline',
    color: Colors.purple,
    softColor: Colors.purpleSoft,
    benefit: 'Özel partner ödülleri ve etki hedefleri açılır.',
  },
  {
    level: 6,
    name: 'Döngü Elçisi',
    minimumExperience: 2400,
    icon: 'megaphone-outline',
    color: Colors.amber,
    softColor: Colors.amberSoft,
    benefit: 'Topluluk görevleri ve elçi rozetleri açılır.',
  },
  {
    level: 7,
    name: 'Sıfır Atık Lideri',
    minimumExperience: 3400,
    icon: 'ribbon-outline',
    color: Colors.navy,
    softColor: Colors.limeSoft,
    benefit: 'Liderlik rozeti ve üst seviye ödüller açılır.',
  },
];

export const getLevelProgress = (experiencePoints: number) => {
  const safeExperience = Math.max(0, experiencePoints);
  const current = [...levels]
    .reverse()
    .find((level) => safeExperience >= level.minimumExperience) ?? levels[0]!;
  const next = levels.find((level) => level.level === current.level + 1);
  const earnedInLevel = safeExperience - current.minimumExperience;
  const levelSpan = next ? next.minimumExperience - current.minimumExperience : Math.max(1, earnedInLevel);

  return {
    current,
    next,
    experiencePoints: safeExperience,
    earnedInLevel,
    levelSpan,
    remaining: next ? Math.max(0, next.minimumExperience - safeExperience) : 0,
    progress: next ? Math.min(1, earnedInLevel / levelSpan) : 1,
  };
};
