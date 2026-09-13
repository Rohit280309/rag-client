import React from 'react';
import { MessageSquareIcon, PlusIcon } from '../../../components/Icons';

interface ChatSidebarProps {
  onNewChat?: () => void;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({ onNewChat }) => {
  return (
    <aside className="workspace-sidebar">
      {/* New Chat Action Button */}
      <button
        type="button"
        className="new-chat-btn"
        onClick={onNewChat}
        id="new-chat-button"
        title="Start a new chat conversation"
      >
        <div className="new-chat-btn-content">
          <span className="new-chat-icon-wrapper">
            <PlusIcon size={18} />
          </span>
          <span>New Chat</span>
        </div>
      </button>

      {/* Recent Chats Section */}
      <div className="sidebar-section">
        <div className="sidebar-section-header">
          <MessageSquareIcon size={16} />
          <span>Recent Chats</span>
        </div>
        <ul className="sidebar-list">
          <li className="sidebar-item active">
            <span>Welcome Session</span>
          </li>
          <li className="sidebar-item">
            <span>Vector Index Pipeline</span>
          </li>
        </ul>
      </div>
    </aside>
  );
};
