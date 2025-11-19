/**
 * ApprovalQueue - Manage approval items
 */

import React, { useState } from 'react';
import { ApprovalQueueProps, ApprovalItem } from '@/types';
import { CheckCircle, XCircle, AlertCircle, MessageSquare, Clock } from 'lucide-react';

export const ApprovalQueue: React.FC<ApprovalQueueProps> = ({
  items,
  onApprove,
  onReject,
  onRevision,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [revisionRequest, setRevisionRequest] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);

  const handleApprove = async (id: string) => {
    setProcessingId(id);
    try {
      await onApprove(id, comments[id]);
      setComments((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setExpandedId(null);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id: string) => {
    setProcessingId(id);
    try {
      await onReject(id, comments[id]);
      setComments((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setExpandedId(null);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRequestRevision = async (id: string) => {
    if (!revisionRequest[id]) {
      alert('Please enter revision request details');
      return;
    }
    setProcessingId(id);
    try {
      await onRevision(id, revisionRequest[id]);
      setRevisionRequest((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setExpandedId(null);
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-50 border-yellow-200';
      case 'APPROVED':
        return 'bg-green-50 border-green-200';
      case 'REJECTED':
        return 'bg-red-50 border-red-200';
      case 'REQUIRES_REVISION':
        return 'bg-blue-50 border-blue-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <AlertCircle size={18} className="text-yellow-600" />;
      case 'APPROVED':
        return <CheckCircle size={18} className="text-green-600" />;
      case 'REJECTED':
        return <XCircle size={18} className="text-red-600" />;
      case 'REQUIRES_REVISION':
        return <MessageSquare size={18} className="text-blue-600" />;
      default:
        return null;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const pendingItems = items.filter((item) => item.status === 'PENDING');
  const processedItems = items.filter((item) => item.status !== 'PENDING');

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-lg shadow">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Approval Queue</h2>
          <p className="text-sm text-gray-600 mt-1">
            {pendingItems.length} pending · {processedItems.length} processed
          </p>
        </div>

        {/* Pending Items */}
        {pendingItems.length > 0 && (
          <div className="p-6 space-y-4">
            <h3 className="font-semibold text-gray-900 text-sm uppercase tracking-wide">
              Pending Approvals
            </h3>
            {pendingItems.map((item: ApprovalItem) => (
              <div
                key={item.approvalId}
                className={`border rounded-lg p-4 ${getStatusColor(item.status)} cursor-pointer transition-colors hover:shadow-md`}
                onClick={() =>
                  setExpandedId(
                    expandedId === item.approvalId ? null : item.approvalId
                  )
                }
              >
                {/* Summary */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    {getStatusIcon(item.status)}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-gray-900">
                        {item.contentType.replace(/_/g, ' ')}
                      </h4>
                      <p className="text-sm text-gray-600 mt-1">
                        ID: {item.approvalId.substring(0, 12)}...
                      </p>
                      {item.preview && (
                        <p className="text-sm text-gray-700 mt-2 line-clamp-2">
                          {item.preview}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-gray-600 flex-shrink-0">
                    <Clock size={14} />
                    {formatDate(item.createdAt)}
                  </div>
                </div>

                {/* Expanded Details */}
                {expandedId === item.approvalId && (
                  <div className="mt-4 pt-4 border-t border-current border-opacity-20 space-y-4">
                    {/* Comments Input */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Comments
                      </label>
                      <textarea
                        value={comments[item.approvalId] || ''}
                        onChange={(e) =>
                          setComments((prev) => ({
                            ...prev,
                            [item.approvalId]: e.target.value,
                          }))
                        }
                        placeholder="Add optional comments..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        rows={3}
                      />
                    </div>

                    {/* Revision Request Input */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Revision Request (if applicable)
                      </label>
                      <textarea
                        value={revisionRequest[item.approvalId] || ''}
                        onChange={(e) =>
                          setRevisionRequest((prev) => ({
                            ...prev,
                            [item.approvalId]: e.target.value,
                          }))
                        }
                        placeholder="Describe what changes are needed..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        rows={3}
                      />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleApprove(item.approvalId);
                        }}
                        disabled={processingId === item.approvalId}
                        className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 flex items-center justify-center gap-2 text-sm font-medium"
                      >
                        <CheckCircle size={16} />
                        {processingId === item.approvalId ? 'Processing...' : 'Approve'}
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRequestRevision(item.approvalId);
                        }}
                        disabled={processingId === item.approvalId}
                        className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 flex items-center justify-center gap-2 text-sm font-medium"
                      >
                        <MessageSquare size={16} />
                        Request Revision
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleReject(item.approvalId);
                        }}
                        disabled={processingId === item.approvalId}
                        className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 flex items-center justify-center gap-2 text-sm font-medium"
                      >
                        <XCircle size={16} />
                        {processingId === item.approvalId ? 'Processing...' : 'Reject'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Processed Items */}
        {processedItems.length > 0 && (
          <div className="p-6 space-y-4 border-t border-gray-200">
            <h3 className="font-semibold text-gray-900 text-sm uppercase tracking-wide">
              Processed
            </h3>
            <div className="space-y-2">
              {processedItems.map((item: ApprovalItem) => (
                <div
                  key={item.approvalId}
                  className={`border rounded-lg p-4 ${getStatusColor(item.status)}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      {getStatusIcon(item.status)}
                      <div>
                        <h4 className="font-medium text-gray-900">
                          {item.contentType.replace(/_/g, ' ')}
                        </h4>
                        {item.decisionComments && (
                          <p className="text-sm text-gray-700 mt-1">
                            {item.decisionComments}
                          </p>
                        )}
                      </div>
                    </div>
                    {item.decidedAt && (
                      <div className="flex items-center gap-1 text-xs text-gray-600 flex-shrink-0">
                        <Clock size={14} />
                        {formatDate(item.decidedAt)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {items.length === 0 && (
          <div className="p-12 text-center">
            <AlertCircle size={32} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">No approval items yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};
