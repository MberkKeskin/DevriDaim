import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useApp } from '@/context/AppContext';
import type { WasteKey } from '@/types';

export type VerificationStatus = 'pending' | 'approved' | 'corrected' | 'rejected';
export type MaintenanceStatus = 'open' | 'scheduled' | 'resolved';

export type PhotoVerification = {
  id: string;
  submittedBy: string;
  submittedAt: string;
  location: string;
  predictedWasteKey: WasteKey;
  confidence: number;
  explanation: string;
  sceneLabel: string;
  status: VerificationStatus;
  reviewedWasteKey?: WasteKey;
  reviewedAt?: string;
};

export type MaintenanceTicket = {
  id: string;
  binName: string;
  issue: string;
  reportedAt: string;
  riskScore: number;
  severity: 'medium' | 'high';
  signals: string[];
  status: MaintenanceStatus;
  assignedCrew?: string;
  updatedAt?: string;
};

export type DailyOperationsReport = {
  id: string;
  generatedAt: string;
  activeBins: number;
  averageFill: number;
  criticalBins: number;
  reviewedPhotos: number;
  activeMaintenance: number;
  resolvedMaintenance: number;
  modelFeedbackExamples: number;
};

type WorkflowState = {
  verifications: PhotoVerification[];
  maintenanceTickets: MaintenanceTicket[];
  reports: DailyOperationsReport[];
};

type ReportInput = Omit<DailyOperationsReport, 'id' | 'generatedAt'>;

type AdminWorkflowValue = WorkflowState & {
  hydrated: boolean;
  pendingVerificationCount: number;
  openMaintenanceCount: number;
  modelFeedbackCount: number;
  reviewVerification: (id: string, reviewedWasteKey: WasteKey | null) => void;
  scheduleMaintenance: (id: string) => void;
  resolveMaintenance: (id: string) => void;
  createReport: (input: ReportInput) => DailyOperationsReport;
};

const STORAGE_PREFIX = 'devridaim-admin-workflow-v1';

const emptyWorkflow = (): WorkflowState => ({
  verifications: [],
  maintenanceTickets: [],
  reports: [],
});

const demoWorkflow = (): WorkflowState => ({
  verifications: [
    {
      id: 'verification-001',
      submittedBy: 'Ayşe Yılmaz',
      submittedAt: 'Bugün 10.18',
      location: '100. Yıl Mahalle İstasyonu',
      predictedWasteKey: 'plastic_bottle',
      confidence: 0.63,
      explanation: 'Şeffaf gövde ve kapak formu PET şişeyle eşleşti; yoğun yansıma güveni düşürdü.',
      sceneLabel: 'Şeffaf içecek ambalajı',
      status: 'pending',
    },
    {
      id: 'verification-002',
      submittedBy: 'Mert Kaya',
      submittedAt: 'Bugün 09.42',
      location: 'Kampüs Döngü Noktası',
      predictedWasteKey: 'glass',
      confidence: 0.71,
      explanation: 'Silindirik form ve parlak yüzey cam sınıfını destekliyor; etiket alanı kısmen kapalı.',
      sceneLabel: 'Etiketli içecek şişesi',
      status: 'pending',
    },
  ],
  maintenanceTickets: [
    {
      id: 'maintenance-001',
      binName: 'Bilkent Ayrıştırma Noktası',
      issue: 'Kapak sensörü aralıklı veri üretiyor',
      reportedAt: 'Bugün 08.55',
      riskScore: 82,
      severity: 'high',
      signals: ['Son 6 saatte 4 bağlantı kesintisi', 'Kapak açık kalma süresi normalin 2,1 katı'],
      status: 'open',
    },
    {
      id: 'maintenance-002',
      binName: 'Çankaya Mobil Toplama',
      issue: 'Doluluk ölçümünde sapma olasılığı',
      reportedAt: 'Dün 16.20',
      riskScore: 58,
      severity: 'medium',
      signals: ['Manuel kayıt ile sensör arasında %12 fark', 'Batarya seviyesi %28'],
      status: 'open',
    },
  ],
  reports: [],
});

const AdminWorkflowContext = createContext<AdminWorkflowValue | null>(null);

const isDemoAdmin = (userId?: string) => userId === 'admin-ankara';

export function AdminWorkflowProvider({ children }: PropsWithChildren) {
  const { authUser } = useApp();
  const [state, setState] = useState<WorkflowState>(() => emptyWorkflow());
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let mounted = true;
    const userId = authUser?.id;
    if (!userId) {
      setState(emptyWorkflow());
      setOwnerId(null);
      setHydrated(true);
      return () => {
        mounted = false;
      };
    }

    setHydrated(false);
    const base = isDemoAdmin(userId) ? demoWorkflow() : emptyWorkflow();
    AsyncStorage.getItem(`${STORAGE_PREFIX}:${userId}`)
      .then((stored) => {
        if (!mounted) return;
        if (stored) {
          try {
            const parsed = JSON.parse(stored) as Partial<WorkflowState>;
            setState({
              verifications: parsed.verifications ?? base.verifications,
              maintenanceTickets: parsed.maintenanceTickets ?? base.maintenanceTickets,
              reports: parsed.reports ?? base.reports,
            });
          } catch {
            setState(base);
          }
        } else {
          setState(base);
        }
        setOwnerId(userId);
      })
      .finally(() => mounted && setHydrated(true));

    return () => {
      mounted = false;
    };
  }, [authUser?.id]);

  useEffect(() => {
    if (!hydrated || !ownerId || ownerId !== authUser?.id) return;
    AsyncStorage.setItem(`${STORAGE_PREFIX}:${ownerId}`, JSON.stringify(state)).catch(() => {
      // Operasyon ekranı çevrimdışı kalabilmeli; depolama hatası etkileşimi durdurmaz.
    });
  }, [authUser?.id, hydrated, ownerId, state]);

  const reviewVerification = useCallback((id: string, reviewedWasteKey: WasteKey | null) => {
    setState((current) => ({
      ...current,
      verifications: current.verifications.map((item) => {
        if (item.id !== id || item.status !== 'pending') return item;
        if (!reviewedWasteKey) {
          return { ...item, status: 'rejected', reviewedAt: new Date().toISOString() };
        }
        return {
          ...item,
          status: reviewedWasteKey === item.predictedWasteKey ? 'approved' : 'corrected',
          reviewedWasteKey,
          reviewedAt: new Date().toISOString(),
        };
      }),
    }));
  }, []);

  const scheduleMaintenance = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      maintenanceTickets: current.maintenanceTickets.map((item) => item.id === id
        ? { ...item, status: 'scheduled', assignedCrew: 'Ekip B', updatedAt: new Date().toISOString() }
        : item),
    }));
  }, []);

  const resolveMaintenance = useCallback((id: string) => {
    setState((current) => ({
      ...current,
      maintenanceTickets: current.maintenanceTickets.map((item) => item.id === id
        ? { ...item, status: 'resolved', updatedAt: new Date().toISOString() }
        : item),
    }));
  }, []);

  const createReport = useCallback((input: ReportInput) => {
    const report: DailyOperationsReport = {
      ...input,
      id: `report-${Date.now()}`,
      generatedAt: new Date().toISOString(),
    };
    setState((current) => ({ ...current, reports: [report, ...current.reports].slice(0, 10) }));
    return report;
  }, []);

  const value = useMemo<AdminWorkflowValue>(() => ({
    ...state,
    hydrated,
    pendingVerificationCount: state.verifications.filter((item) => item.status === 'pending').length,
    openMaintenanceCount: state.maintenanceTickets.filter((item) => item.status !== 'resolved').length,
    modelFeedbackCount: state.verifications.filter((item) => item.status === 'approved' || item.status === 'corrected').length,
    reviewVerification,
    scheduleMaintenance,
    resolveMaintenance,
    createReport,
  }), [createReport, hydrated, resolveMaintenance, reviewVerification, scheduleMaintenance, state]);

  return <AdminWorkflowContext.Provider value={value}>{children}</AdminWorkflowContext.Provider>;
}

export function useAdminWorkflow() {
  const context = useContext(AdminWorkflowContext);
  if (!context) throw new Error('useAdminWorkflow, AdminWorkflowProvider içinde kullanılmalıdır.');
  return context;
}
