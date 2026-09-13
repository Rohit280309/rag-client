import React, { useState } from 'react';
import { ChatHeader } from './components/ChatHeader';
import { ChatSidebar } from './components/ChatSidebar';
import { ChatMain } from './components/ChatMain';
import type { UploadedDocument } from './components/DocumentUploadCard';

export const ChatDashboard: React.FC = () => {
  const [activeDocument, setActiveDocument] = useState<UploadedDocument | null>(null);
  const [chatSessionKey, setChatSessionKey] = useState(0);

  const handleNewChat = () => {
    setActiveDocument(null);
    setChatSessionKey((prev) => prev + 1);
  };

  return (
    <div className="dashboard-layout">
      {/* Top Navbar */}
      <ChatHeader />

      {/* Main Workspace */}
      <div className="workspace-container">
        {/* Knowledge / Sessions Sidebar */}
        <ChatSidebar
          onNewChat={handleNewChat}
          activeDocument={activeDocument}
        />

        {/* Main Chat Area */}
        <ChatMain
          key={chatSessionKey}
          activeDocument={activeDocument}
          setActiveDocument={setActiveDocument}
        />
      </div>
    </div>
  );
};

export default ChatDashboard;
