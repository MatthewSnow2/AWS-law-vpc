/**
 * ConversationSidebar - List and manage conversations
 */

import React, { useEffect } from 'react';
import { ConversationSidebarProps, Conversation } from '@/types';
import { Plus, MessageSquare, Trash2, Clock } from 'lucide-react';

export const ConversationSidebar: React.FC<ConversationSidebarProps> = ({
  conversations,
  activeConversation,
  onSelectConversation,
  onNewConversation,
}) => {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);

  const filteredConversations = conversations.filter(
    (conv) =>
      conv.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      conv.matterId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString();
  };

  return (
    <div className="w-64 border-r border-gray-200 bg-gray-50 flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <button
          onClick={onNewConversation}
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
        >
          <Plus size={18} />
          New Conversation
        </button>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-gray-200">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search conversations..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
        />
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto">
        {filteredConversations.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-sm">
            {conversations.length === 0
              ? 'No conversations yet. Create one to start.'
              : 'No conversations match your search.'}
          </div>
        ) : (
          <div className="space-y-1 p-2">
            {filteredConversations.map((conversation: Conversation) => (
              <div
                key={conversation.conversationId}
                onClick={() => onSelectConversation(conversation.conversationId)}
                className={`p-3 rounded-lg cursor-pointer transition-colors ${
                  activeConversation === conversation.conversationId
                    ? 'bg-blue-100 border-l-4 border-blue-600'
                    : 'hover:bg-gray-100'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate text-sm">
                      {conversation.title}
                    </h3>
                    {conversation.matterId && (
                      <p className="text-xs text-gray-500 truncate">
                        Matter: {conversation.matterId}
                      </p>
                    )}
                    <div className="flex items-center gap-1 text-xs text-gray-400 mt-1">
                      <Clock size={12} />
                      {formatDate(conversation.updatedAt)}
                    </div>
                  </div>
                  <div className="flex-shrink-0 text-xs bg-gray-200 text-gray-700 rounded px-2 py-1">
                    {conversation.messageCount}
                  </div>
                </div>

                {conversation.lastMessage && (
                  <p className="text-xs text-gray-600 mt-2 line-clamp-2">
                    {conversation.lastMessage}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 text-xs text-gray-500 text-center">
        {conversations.length} conversation{conversations.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
};
