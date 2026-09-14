import React from 'react';
import { MessageSquareIcon, PlusIcon, FileTextIcon, TrashIcon } from '../../../components/Icons';
import type { ChatItem } from '../../../api/chat';

interface ChatSidebarProps {
  chats: ChatItem[];
  currentChatId: string | null;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: string) => void;
  isLoading?: boolean;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  chats,
  currentChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  isLoading = false,
}) => {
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
          {/* Active unsaved new conversation pill if no chat is currently selected */}
          {!currentChatId && (
            <li className="sidebar-item active">
              <div className="sidebar-item-content">
                <div className="sidebar-item-main">
                  <PlusIcon size={14} className="text-accent" />
                  <span className="sidebar-item-title">New Conversation</span>
                </div>
              </div>
            </li>
          )}

          {chats.map((chat) => {
            const isActive = chat.id === currentChatId;
            const hasDocs = chat.documents && chat.documents.length > 0;
            const displayName =
              chat.title ||
              (hasDocs ? chat.documents[0]?.document?.fileName : null) ||
              'Conversation';

            return (
              <li
                key={chat.id}
                className={`sidebar-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelectChat(chat.id)}
              >
                <div className="sidebar-item-content">
                  <div className="sidebar-item-main">
                    {hasDocs ? (
                      <FileTextIcon
                        size={14}
                        className={isActive ? 'text-accent' : ''}
                      />
                    ) : (
                      <MessageSquareIcon
                        size={14}
                        className={isActive ? 'text-accent' : ''}
                      />
                    )}
                    <span className="sidebar-item-title" title={displayName}>
                      {displayName}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="sidebar-delete-btn"
                    title="Delete chat"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteChat(chat.id);
                    }}
                  >
                    <TrashIcon size={13} />
                  </button>
                </div>
              </li>
            );
          })}

          {!isLoading && chats.length === 0 && currentChatId && (
            <div className="sidebar-empty-hint">No past conversations</div>
          )}
        </ul>
      </div>
    </aside>
  );
};

export default ChatSidebar;
