/**
 * Custom hook for API integration
 */

import { useState, useCallback } from 'react';
import axios, { AxiosInstance, AxiosError } from 'axios';
import { ApiError } from '@/types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://your-api-endpoint.com';

let axiosInstance: AxiosInstance;

/**
 * Initialize axios instance
 */
export function getApiInstance(): AxiosInstance {
  if (!axiosInstance) {
    axiosInstance = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add authorization header if token exists
    axiosInstance.interceptors.request.use((config) => {
      const token = localStorage.getItem('authToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle response errors
    axiosInstance.interceptors.response.use(
      (response) => response,
      (error: AxiosError<ApiError>) => {
        if (error.response?.status === 401) {
          // Clear token and redirect to login
          localStorage.removeItem('authToken');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  return axiosInstance;
}

/**
 * useApi hook
 */
export function useApi<T = unknown>() {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const api = getApiInstance();

  /**
   * Send chat message
   */
  const sendMessage = useCallback(
    async (conversationId: string, userId: string, content: string, intent?: string) => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.post('/messages', {
          conversationId,
          userId,
          messageContent: content,
          intent,
        });
        setData(response.data);
        return response.data;
      } catch (err) {
        const apiError = parseError(err);
        setError(apiError);
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [api]
  );

  /**
   * Upload document
   */
  const uploadDocument = useCallback(
    async (conversationId: string, matterId: string, file: File) => {
      setLoading(true);
      setError(null);
      try {
        const formData = new FormData();
        formData.append('conversationId', conversationId);
        formData.append('matterId', matterId);
        formData.append('fileName', file.name);
        formData.append('fileContent', file);

        const response = await api.post('/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        setData(response.data);
        return response.data;
      } catch (err) {
        const apiError = parseError(err);
        setError(apiError);
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [api]
  );

  /**
   * Get conversations
   */
  const getConversations = useCallback(
    async (userId: string, limit?: number) => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get('/conversations', {
          params: { userId, limit },
        });
        setData(response.data);
        return response.data;
      } catch (err) {
        const apiError = parseError(err);
        setError(apiError);
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [api]
  );

  /**
   * Get conversation details
   */
  const getConversationDetails = useCallback(
    async (conversationId: string) => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get(`/conversations/${conversationId}`);
        setData(response.data);
        return response.data;
      } catch (err) {
        const apiError = parseError(err);
        setError(apiError);
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [api]
  );

  /**
   * Get workflow status
   */
  const getWorkflowStatus = useCallback(
    async (workflowId: string) => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get(`/workflow/${workflowId}`);
        setData(response.data);
        return response.data;
      } catch (err) {
        const apiError = parseError(err);
        setError(apiError);
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [api]
  );

  /**
   * Get approval queue
   */
  const getApprovalQueue = useCallback(
    async (status?: string, limit?: number) => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.get('/approval-queue', {
          params: { status, limit },
        });
        setData(response.data);
        return response.data;
      } catch (err) {
        const apiError = parseError(err);
        setError(apiError);
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [api]
  );

  /**
   * Make approval decision
   */
  const approveItem = useCallback(
    async (
      approvalId: string,
      decision: 'approved' | 'rejected' | 'requires_revision',
      comments?: string
    ) => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.put(`/approval-queue/${approvalId}`, {
          decision,
          comments,
        });
        setData(response.data);
        return response.data;
      } catch (err) {
        const apiError = parseError(err);
        setError(apiError);
        throw apiError;
      } finally {
        setLoading(false);
      }
    },
    [api]
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    data,
    loading,
    error,
    sendMessage,
    uploadDocument,
    getConversations,
    getConversationDetails,
    getWorkflowStatus,
    getApprovalQueue,
    approveItem,
    clearError,
  };
}

/**
 * Parse error from axios
 */
function parseError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    return {
      statusCode: error.response?.status || 500,
      error: error.response?.data?.error || 'Unknown error',
      errorCode: error.response?.data?.errorCode || 'UNKNOWN_ERROR',
      details: error.response?.data?.details,
    };
  }

  return {
    statusCode: 500,
    error: 'An unexpected error occurred',
    errorCode: 'INTERNAL_ERROR',
  };
}
