/**
 * ChatInterface - Main chat component
 */

import React, { useEffect, useRef } from 'react';
import { useChatStore, useChatMessages, useActiveConversation, useChatLoading } from '@/stores/chatStore';
import { MessageBubble } from './MessageBubble';
import { ChatInput } from './ChatInput';
import { FileUpload } from './FileUpload';
import { Message } from '@/types';

export interface ChatInterfaceProps {
  conversationId?: string;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ conversationId }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const messages = useChatMessages();
  const activeConversation = useActiveConversation();
  const loading = useChatLoading();
  const { sendMessage, uploadDocument, startConversation, loadConversation } = useChatStore();

  // Initialize conversation
  useEffect(() => {
    if (conversationId) {
      loadConversation(conversationId);
    } else if (!activeConversation) {
      startConversation('New Conversation');
    }
  }, [conversationId, activeConversation, loadConversation, startConversation]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (content: string, intent?: string) => {
    if (!content.trim()) return;
    await sendMessage(content, intent);
  };

  const handleUploadFile = async (file: File) => {
    if (!activeConversation?.matterId) {
      alert('Please select a matter for this conversation');
      return;
    }
    await uploadDocument(file, activeConversation.matterId);
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header */}
      <div className="border-b border-gray-200 px-6 py-4">
        <h1 className="text-2xl font-bold text-gray-900">
          {activeConversation?.title || 'Loading...'}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          {activeConversation?.messageCount || 0} messages
        </p>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-gray-500 text-lg">
              Start a conversation by typing a message or uploading a document.
            </p>
          </div>
        )}

        {messages.map((message: Message) => (
          <MessageBubble key={message.messageId} message={message} isUser={message.role === 'user'} />
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-gray-200 px-6 py-4 space-y-4">
        <FileUpload onUpload={handleUploadFile} loading={loading} />
        <ChatInput onSend={handleSendMessage} loading={loading} />
      </div>
    </div>
  );
};
