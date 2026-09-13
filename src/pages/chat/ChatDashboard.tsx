import React, { useState } from 'react';
import { ChatHeader } from './components/ChatHeader';
import { ChatSidebar } from './components/ChatSidebar';
import { ChatMain } from './components/ChatMain';

export const ChatDashboard: React.FC = () => {
  const [chatSessionKey, setChatSessionKey] = useState(0);

  const handleNewChat = () => {
    setChatSessionKey((prev) => prev + 1);
  };

  return (
    <div className="dashboard-layout">
      {/* Top Navbar */}
      <ChatHeader />

      {/* Main Workspace */}
      <div className="workspace-container">
        {/* Knowledge / Sessions Sidebar */}
        <ChatSidebar onNewChat={handleNewChat} />

        {/* Main Chat Area */}
        <ChatMain key={chatSessionKey} />
      </div>
    </div>
  );
};

export default ChatDashboard;
