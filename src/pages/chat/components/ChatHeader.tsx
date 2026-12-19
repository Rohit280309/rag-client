import React from 'react';
import { useAuth } from '../../../context/useAuth';
import {
  BrainIcon,
  LogOutIcon,
  UserIcon,
  MenuIcon,
  XIcon,
  BarChartIcon,
} from '../../../components/Icons';

interface ChatHeaderProps {
  isSidebarOpen?: boolean;
  onToggleSidebar?: () => void;
  onOpenUsage?: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  isSidebarOpen = false,
  onToggleSidebar,
  onOpenUsage,
}) => {
  const { user, logout } = useAuth();

  return (
    <header className="dashboard-header">
      <div className="brand-group">
        {onToggleSidebar && (
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onToggleSidebar}
            aria-label={isSidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isSidebarOpen}
          >
            {isSidebarOpen ? <XIcon size={20} /> : <MenuIcon size={20} />}
          </button>
        )}
        <div className="brand-icon">
          <BrainIcon size={22} className="text-accent" />
        </div>
        <span className="brand-name">CogniRAG</span>
        <span className="version-tag">Chat Engine v1.0</span>
      </div>

      <div className="user-profile-bar">
        {onOpenUsage && (
          <button
            type="button"
            className="usage-trigger-btn"
            onClick={onOpenUsage}
            title="View your AI usage & cost"
            aria-label="View your AI usage"
          >
            <BarChartIcon size={16} />
            <span className="usage-trigger-label">Usage</span>
          </button>
        )}
        <div className="user-info-pill">
          <div className="avatar-circle">
            <UserIcon size={16} />
          </div>
          <div className="user-details">
            <span className="user-name">{user?.name || 'Explorer'}</span>
            <span className="user-email">{user?.email}</span>
          </div>
        </div>
        <button type="button" className="logout-button" onClick={logout} title="Sign Out" aria-label="Sign Out">
          <LogOutIcon size={16} />
          <span className="logout-label">Sign Out</span>
        </button>
      </div>
    </header>
  );
};
