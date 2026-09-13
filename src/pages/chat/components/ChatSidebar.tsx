import React from 'react';
import { MessageSquareIcon, PlusIcon, FileTextIcon } from '../../../components/Icons';
import type { UploadedDocument } from './DocumentUploadCard';

interface ChatSidebarProps {
  onNewChat?: () => void;
  activeDocument?: UploadedDocument | null;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({ onNewChat, activeDocument }) => {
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
          {activeDocument ? (
            <li className="sidebar-item active">
              <FileTextIcon size={14} className="text-accent" />
              <span className="truncate-text" title={activeDocument.name}>
                {activeDocument.name}
              </span>
            </li>
          ) : (
            <li className="sidebar-item active">
              <PlusIcon size={14} />
              <span>New Conversation</span>
            </li>
          )}
          <li className="sidebar-item">
            <FileTextIcon size={14} />
            <span>Vector Index Pipeline.pdf</span>
          </li>
          <li className="sidebar-item">
            <FileTextIcon size={14} />
            <span>API Specification.md</span>
          </li>
        </ul>
      </div>
    </aside>
  );
};
