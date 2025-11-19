/**
 * Zustand store for approval queue state management
 */

import { create } from 'zustand';
import { ApprovalState, ApprovalItem } from '@/types';
import { useApi } from '@/hooks/useApi';

/**
 * Create approval store
 */
export const useApprovalStore = create<ApprovalState>((set, get) => {
  const api = useApi();

  return {
    // State
    items: [],
    isLoading: false,
    error: null,

    // Actions
    loadApprovals: async () => {
      set({ isLoading: true, error: null });
      try {
        const data = await api.getApprovalQueue('PENDING', 50);
        set({
          items: data.approvalItems || [],
          isLoading: false,
        });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Failed to load approvals',
          isLoading: false,
        });
      }
    },

    approveItem: async (id: string, comments?: string) => {
      set({ isLoading: true, error: null });
      try {
        await api.approveItem(id, 'approved', comments);

        // Update items list - remove approved item
        set((state) => ({
          items: state.items.filter((item) => item.approvalId !== id),
          isLoading: false,
        }));
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Failed to approve item',
          isLoading: false,
        });
      }
    },

    rejectItem: async (id: string, comments?: string) => {
      set({ isLoading: true, error: null });
      try {
        await api.approveItem(id, 'rejected', comments);

        // Update items list - remove rejected item
        set((state) => ({
          items: state.items.filter((item) => item.approvalId !== id),
          isLoading: false,
        }));
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Failed to reject item',
          isLoading: false,
        });
      }
    },

    requestRevision: async (id: string, request: string) => {
      set({ isLoading: true, error: null });
      try {
        await api.approveItem(id, 'requires_revision', request);

        // Update item status
        set((state) => ({
          items: state.items.map((item) =>
            item.approvalId === id
              ? { ...item, status: 'REQUIRES_REVISION' as const }
              : item
          ),
          isLoading: false,
        }));
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Failed to request revision',
          isLoading: false,
        });
      }
    },

    clearError: () => set({ error: null }),
  };
});

/**
 * Selectors
 */
export const useApprovalItems = () => useApprovalStore((state) => state.items);
export const useApprovalLoading = () => useApprovalStore((state) => state.isLoading);
export const useApprovalError = () => useApprovalStore((state) => state.error);
export const usePendingApprovals = () =>
  useApprovalStore((state) => state.items.filter((item) => item.status === 'PENDING'));
