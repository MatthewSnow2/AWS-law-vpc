/**
 * Zustand store for chat state management
 */

import { create } from 'zustand';
import { ChatState, Conversation, ConversationDetails, Message } from '@/types';
import { useApi } from '@/hooks/useApi';

/**
 * Create chat store
 */
export const useChatStore = create<ChatState>((set, get) => {
  const api = useApi();
  const userId = localStorage.getItem('userId') || 'default-user';

  return {
    // State
    conversations: [],
    activeConversation: null,
    messages: [],
    isLoading: false,
    error: null,

    // Actions
    startConversation: async (title: string, matterId?: string) => {
      set({ isLoading: true, error: null });
      try {
        // Generate conversation ID (in production, backend would do this)
        const conversationId = `conv-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        const newConversation: Conversation = {
          conversationId,
          userId,
          matterId,
          title,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          messageCount: 0,
        };

        set((state) => ({
          conversations: [newConversation, ...state.conversations],
          activeConversation: {
            ...newConversation,
            messages: [],
            documents: [],
          },
          messages: [],
          isLoading: false,
        }));
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Failed to start conversation',
          isLoading: false,
        });
      }
    },

    loadConversation: async (conversationId: string) => {
      set({ isLoading: true, error: null });
      try {
        const data = await api.getConversationDetails(conversationId);
        set({
          activeConversation: data.conversation,
          messages: data.messages,
          isLoading: false,
        });
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Failed to load conversation',
          isLoading: false,
        });
      }
    },

    sendMessage: async (content: string, intent?: string) => {
      const state = get();
      if (!state.activeConversation) {
        set({ error: 'No active conversation' });
        return;
      }

      set({ isLoading: true, error: null });

      try {
        // Add user message optimistically
        const userMessage: Message = {
          conversationId: state.activeConversation.conversationId,
          messageId: `msg-${Date.now()}`,
          timestamp: new Date().toISOString(),
          role: 'user',
          content,
        };

        set((s) => ({
          messages: [...s.messages, userMessage],
        }));

        // Send to API
        const response = await api.sendMessage(
          state.activeConversation.conversationId,
          userId,
          content,
          intent
        );

        // Add assistant response
        const assistantMessage: Message = {
          conversationId: state.activeConversation.conversationId,
          messageId: response.messageId,
          timestamp: response.timestamp,
          role: 'assistant',
          content: response.response,
          citations: response.citations,
          workflowId: response.workflowId,
        };

        set((s) => ({
          messages: [...s.messages, assistantMessage],
          isLoading: false,
        }));
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Failed to send message',
          isLoading: false,
        });
      }
    },

    uploadDocument: async (file: File, matterId: string) => {
      const state = get();
      if (!state.activeConversation) {
        set({ error: 'No active conversation' });
        return;
      }

      set({ isLoading: true, error: null });

      try {
        const response = await api.uploadDocument(
          state.activeConversation.conversationId,
          matterId,
          file
        );

        // Update active conversation documents
        if (state.activeConversation) {
          set({
            activeConversation: {
              ...state.activeConversation,
              documents: [
                ...state.activeConversation.documents,
                {
                  documentId: response.documentId,
                  matterId,
                  fileName: response.fileName,
                  uploadedBy: userId,
                  uploadedAt: new Date().toISOString(),
                  s3Uri: response.s3Uri,
                  documentType: 'other',
                  status: response.status,
                  fileSize: file.size,
                },
              ],
            },
            isLoading: false,
          });
        }
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Failed to upload document',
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
export const useChatMessages = () => useChatStore((state) => state.messages);
export const useActiveConversation = () => useChatStore((state) => state.activeConversation);
export const useChatLoading = () => useChatStore((state) => state.isLoading);
export const useChatError = () => useChatStore((state) => state.error);
