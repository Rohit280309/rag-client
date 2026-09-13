import React from 'react';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/useAuth';
import { AuthScreen } from './components/AuthScreen';
import { ChatDashboard } from './components/ChatDashboard';
import { BrainIcon, LoaderIcon } from './components/Icons';

const AppContent: React.FC = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="loading-splash">
        <div className="loading-logo">
          <BrainIcon size={32} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.9rem' }}>
          <LoaderIcon size={18} />
          <span>Initializing CogniRAG session...</span>
        </div>
      </div>
    );
  }

  return user ? <ChatDashboard /> : <AuthScreen />;
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
