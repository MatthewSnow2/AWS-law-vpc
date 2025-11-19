/**
 * MessageBubble - Individual message display component
 */

import React from 'react';
import { MessageBubbleProps } from '@/types';
import { FileText, ExternalLink } from 'lucide-react';

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, isUser }) => {
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div
        className={`max-w-xs lg:max-w-md xl:max-w-lg px-4 py-3 rounded-lg ${
          isUser
            ? 'bg-blue-600 text-white rounded-br-none'
            : 'bg-gray-100 text-gray-900 rounded-bl-none'
        }`}
      >
        {/* Message Content */}
        <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>

        {/* Citations */}
        {message.citations && message.citations.length > 0 && !isUser && (
          <div className="mt-3 pt-3 border-t border-gray-300">
            <p className="text-xs font-semibold opacity-75 mb-2">Citations:</p>
            <div className="space-y-1">
              {message.citations.map((citation, idx) => (
                <div
                  key={idx}
                  className="text-xs opacity-75 flex items-start gap-2 hover:opacity-100 cursor-pointer"
                >
                  <FileText size={14} className="flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-medium">{citation.documentName}</p>
                    {citation.pageNumber && (
                      <p className="text-xs">Page {citation.pageNumber}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Timestamp */}
        <p className={`text-xs mt-2 ${isUser ? 'text-blue-100' : 'text-gray-500'}`}>
          {formatTime(message.timestamp)}
        </p>

        {/* Workflow Info */}
        {message.workflowId && !isUser && (
          <div className="mt-2 pt-2 border-t border-gray-300">
            <p className="text-xs font-semibold opacity-75">Workflow: {message.workflowId}</p>
          </div>
        )}
      </div>
    </div>
  );
};
