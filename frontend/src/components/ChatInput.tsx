/**
 * ChatInput - Message input component
 */

import React, { useState } from 'react';
import { ChatInputProps } from '@/types';
import { Send } from 'lucide-react';

export const ChatInput: React.FC<ChatInputProps> = ({ onSend, loading }) => {
  const [message, setMessage] = useState('');
  const [intent, setIntent] = useState<string>('general');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !loading) {
      onSend(message);
      setMessage('');
    }
  };

  const intents = [
    { value: 'general', label: 'General Question' },
    { value: 'summarize', label: 'Summarize' },
    { value: 'analyze', label: 'Analyze' },
    { value: 'draft', label: 'Draft' },
    { value: 'review', label: 'Review' },
    { value: 'search', label: 'Search' },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* Intent Selector */}
      <select
        value={intent}
        onChange={(e) => setIntent(e.target.value)}
        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        disabled={loading}
      >
        {intents.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {/* Message Input */}
      <div className="flex gap-2">
        <input
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type your message..."
          disabled={loading}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-100"
        />
        <button
          type="submit"
          disabled={loading || !message.trim()}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 flex items-center gap-2"
        >
          <Send size={18} />
          {loading ? 'Sending...' : 'Send'}
        </button>
      </div>
    </form>
  );
};
