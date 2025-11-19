/**
 * App - Main application component
 */

import React from 'react';
import { ChatInterface } from '@/components/ChatInterface';
import './App.css';

function App() {
  return (
    <div className="h-screen bg-white">
      <ChatInterface />
    </div>
  );
}

export default App;
