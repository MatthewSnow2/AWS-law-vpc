/**
 * Zustand store for UI state management
 */

import { create } from 'zustand';
import { UIState } from '@/types';

/**
 * Create UI store
 */
export const useUIStore = create<UIState>((set) => ({
  // State
  sidebarOpen: true,
  approvalsVisible: false,
  citationsVisible: true,

  // Actions
  toggleSidebar: () =>
    set((state) => ({
      sidebarOpen: !state.sidebarOpen,
    })),

  toggleApprovals: () =>
    set((state) => ({
      approvalsVisible: !state.approvalsVisible,
    })),

  toggleCitations: () =>
    set((state) => ({
      citationsVisible: !state.citationsVisible,
    })),
}));

/**
 * Selectors
 */
export const useSidebarOpen = () => useUIStore((state) => state.sidebarOpen);
export const useApprovalsVisible = () => useUIStore((state) => state.approvalsVisible);
export const useCitationsVisible = () => useUIStore((state) => state.citationsVisible);
