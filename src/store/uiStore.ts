import { create } from 'zustand';
import type { SortConfig } from '../types';

type ModalType = 'account' | 'accountEdit' | 'cash' | 'order' | 'closeOrder' | 'import' | null;
type RangeType = '100' | 'year' | 'all';
type FilterType = 'all' | 'open' | 'closed';
type ChartTab = 'equity' | 'pnl' | 'winrate' | 'holding';

interface PendingUndo {
  type: 'order' | 'cash';
  id: string;
  label: string;
  timerId: ReturnType<typeof setTimeout>;
}

interface UIStore {
  activeRange: RangeType;
  activeFilter: FilterType;
  searchQuery: string;
  sortConfig: SortConfig;
  activeChartTab: ChartTab;
  openModal: ModalType;
  closingOrderId: string | null;
  pendingUndo: PendingUndo | null;

  setRange: (r: RangeType) => void;
  setFilter: (f: FilterType) => void;
  setSearchQuery: (q: string) => void;
  setSortConfig: (config: SortConfig) => void;
  setChartTab: (t: ChartTab) => void;
  setModal: (m: ModalType, orderId?: string) => void;
  closeModal: () => void;

  scheduleDelete: (
    type: 'order' | 'cash',
    id: string,
    label: string,
    onConfirm: (id: string) => void
  ) => void;
  cancelUndo: () => void;
  clearUndo: () => void;
}

export const useUIStore = create<UIStore>((set, get) => ({
  activeRange: '100',
  activeFilter: 'all',
  searchQuery: '',
  sortConfig: { field: 'openDate', dir: null },
  activeChartTab: 'equity',
  openModal: null,
  closingOrderId: null,
  pendingUndo: null,

  setRange: (r) => set({ activeRange: r }),
  setFilter: (f) => set({ activeFilter: f }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setSortConfig: (config) => set({ sortConfig: config }),
  setChartTab: (t) => set({ activeChartTab: t }),

  setModal: (m, orderId) => set({ openModal: m, closingOrderId: orderId ?? null }),
  closeModal: () => set({ openModal: null, closingOrderId: null }),

  scheduleDelete: (type, id, label, onConfirm) => {
    const { pendingUndo } = get();
    if (pendingUndo) {
      clearTimeout(pendingUndo.timerId);
    }
    const timerId = setTimeout(() => {
      onConfirm(id);
      set({ pendingUndo: null });
    }, 5000);
    set({ pendingUndo: { type, id, label, timerId } });
  },

  cancelUndo: () => {
    const { pendingUndo } = get();
    if (pendingUndo) clearTimeout(pendingUndo.timerId);
    set({ pendingUndo: null });
  },

  clearUndo: () => {
    set({ pendingUndo: null });
  },
}));
