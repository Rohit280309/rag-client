import React from 'react';
import { useAuth } from '../../../context/useAuth';
import { BrainIcon, LogOutIcon, UserIcon } from '../../../components/Icons';

export const ChatHeader: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <header className="dashboard-header">
      <div className="brand-group">
        <div className="brand-icon">
          <BrainIcon size={22} className="text-accent" />
        </div>
        <span className="brand-name">CogniRAG</span>
        <span className="version-tag">Chat Engine v1.0</span>
      </div>

      <div className="user-profile-bar">
        <div className="user-info-pill">
          <div className="avatar-circle">
            <UserIcon size={16} />
          </div>
          <div className="user-details">
            <span className="user-name">{user?.name || 'Explorer'}</span>
            <span className="user-email">{user?.email}</span>
          </div>
        </div>
        <button type="button" className="logout-button" onClick={logout} title="Sign Out">
          <LogOutIcon size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </header>
  );
};
