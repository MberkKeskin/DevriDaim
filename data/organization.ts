import { Colors } from '@/constants/theme';
import type { WasteKey } from '@/types';

export type RegionId = 'cankaya' | 'yenimahalle' | 'golbasi';

export type RegionMetric = {
  id: RegionId;
  name: string;
  collectedKg: number;
  recyclingRate: number;
  targetRate: number;
  processingEnergyKwh: number;
  carbonSavedKg: number;
  contaminationRate: number;
  activeBins: number;
};

export type DailyMaterialCollection = {
  day: string;
  materials: Record<WasteKey, number>;
};

export type MaterialMetric = {
  key: WasteKey;
  collectedKg: number;
  share: number;
  processingEnergyKwh: number;
  recoveryRate: number;
  contaminationRate: number;
  trend: number;
};

export const regionMetrics: RegionMetric[] = [
  { id: 'cankaya', name: 'Çankaya', collectedKg: 12840, recyclingRate: 68, targetRate: 75, processingEnergyKwh: 3240, carbonSavedKg: 4810, contaminationRate: 7.2, activeBins: 38 },
  { id: 'yenimahalle', name: 'Yenimahalle', collectedKg: 9460, recyclingRate: 61, targetRate: 70, processingEnergyKwh: 2480, carbonSavedKg: 3520, contaminationRate: 9.4, activeBins: 29 },
  { id: 'golbasi', name: 'Gölbaşı', collectedKg: 6240, recyclingRate: 57, targetRate: 65, processingEnergyKwh: 1710, carbonSavedKg: 2190, contaminationRate: 11.1, activeBins: 19 },
];

export const materialMetrics: MaterialMetric[] = [
  { key: 'paper', collectedKg: 8120, share: 28.5, processingEnergyKwh: 812, recoveryRate: 84, contaminationRate: 5.1, trend: 8.4 },
  { key: 'plastic_bottle', collectedKg: 6980, share: 24.5, processingEnergyKwh: 1745, recoveryRate: 71, contaminationRate: 10.8, trend: 12.1 },
  { key: 'glass', collectedKg: 5120, share: 18, processingEnergyKwh: 614, recoveryRate: 88, contaminationRate: 3.9, trend: 3.6 },
  { key: 'aluminum_can', collectedKg: 3710, share: 13, processingEnergyKwh: 445, recoveryRate: 92, contaminationRate: 4.4, trend: 6.8 },
  { key: 'organic', collectedKg: 3420, share: 12, processingEnergyKwh: 513, recoveryRate: 64, contaminationRate: 14.2, trend: 15.3 },
  { key: 'battery', collectedKg: 1140, share: 4, processingEnergyKwh: 285, recoveryRate: 96, contaminationRate: 1.2, trend: 2.1 },
];

export const weeklyCollectionByRegion: Record<RegionId, DailyMaterialCollection[]> = {
  cankaya: [
    { day: 'Pzt', materials: { paper: 100, plastic_bottle: 90, glass: 65, aluminum_can: 45, organic: 90, battery: 10 } },
    { day: 'Sal', materials: { paper: 120, plastic_bottle: 105, glass: 70, aluminum_can: 50, organic: 110, battery: 11 } },
    { day: 'Çar', materials: { paper: 110, plastic_bottle: 95, glass: 62, aluminum_can: 45, organic: 92, battery: 10 } },
    { day: 'Per', materials: { paper: 130, plastic_bottle: 120, glass: 75, aluminum_can: 55, organic: 115, battery: 12 } },
    { day: 'Cum', materials: { paper: 145, plastic_bottle: 130, glass: 82, aluminum_can: 60, organic: 125, battery: 13 } },
    { day: 'Cmt', materials: { paper: 90, plastic_bottle: 80, glass: 55, aluminum_can: 38, organic: 85, battery: 8 } },
    { day: 'Paz', materials: { paper: 70, plastic_bottle: 65, glass: 45, aluminum_can: 30, organic: 70, battery: 6 } },
  ],
  yenimahalle: [
    { day: 'Pzt', materials: { paper: 72, plastic_bottle: 78, glass: 48, aluminum_can: 34, organic: 75, battery: 7 } },
    { day: 'Sal', materials: { paper: 86, plastic_bottle: 92, glass: 54, aluminum_can: 38, organic: 82, battery: 8 } },
    { day: 'Çar', materials: { paper: 80, plastic_bottle: 88, glass: 50, aluminum_can: 36, organic: 86, battery: 8 } },
    { day: 'Per', materials: { paper: 94, plastic_bottle: 102, glass: 58, aluminum_can: 42, organic: 94, battery: 9 } },
    { day: 'Cum', materials: { paper: 106, plastic_bottle: 112, glass: 64, aluminum_can: 46, organic: 102, battery: 10 } },
    { day: 'Cmt', materials: { paper: 64, plastic_bottle: 70, glass: 42, aluminum_can: 29, organic: 68, battery: 6 } },
    { day: 'Paz', materials: { paper: 52, plastic_bottle: 58, glass: 34, aluminum_can: 24, organic: 60, battery: 5 } },
  ],
  golbasi: [
    { day: 'Pzt', materials: { paper: 48, plastic_bottle: 52, glass: 31, aluminum_can: 22, organic: 58, battery: 5 } },
    { day: 'Sal', materials: { paper: 56, plastic_bottle: 61, glass: 35, aluminum_can: 25, organic: 64, battery: 5 } },
    { day: 'Çar', materials: { paper: 50, plastic_bottle: 57, glass: 33, aluminum_can: 23, organic: 68, battery: 5 } },
    { day: 'Per', materials: { paper: 62, plastic_bottle: 68, glass: 39, aluminum_can: 27, organic: 72, battery: 6 } },
    { day: 'Cum', materials: { paper: 68, plastic_bottle: 74, glass: 42, aluminum_can: 30, organic: 78, battery: 6 } },
    { day: 'Cmt', materials: { paper: 42, plastic_bottle: 46, glass: 28, aluminum_can: 19, organic: 55, battery: 4 } },
    { day: 'Paz', materials: { paper: 34, plastic_bottle: 39, glass: 24, aluminum_can: 16, organic: 48, battery: 4 } },
  ],
};

export const materialColors: Record<WasteKey, string> = {
  paper: '#4F8FD1',
  plastic_bottle: Colors.amber,
  glass: Colors.green,
  aluminum_can: '#8B78D8',
  organic: '#7A9D45',
  battery: Colors.red,
};
