import React from 'react';
import { AuthShowcase } from './components/AuthShowcase';
import { AuthForm } from './components/AuthForm';
import { BrainIcon } from '../../components/Icons';

export const AuthScreen: React.FC = () => {
  return (
    <div className="auth-page">
      {/* Dynamic Background Glows */}
      <div className="ambient-glow glow-top-left" />
      <div className="ambient-glow glow-bottom-right" />
      <div className="ambient-grid" />

      <div className="auth-container">
        {/* Mobile/Tablet Compact Brand Header (shown when AuthShowcase is hidden) */}
        <div className="auth-mobile-brand">
          <div className="brand-logo-glow">
            <BrainIcon size={24} className="text-accent" />
          </div>
          <div className="brand-text">
            <span className="brand-title">CogniRAG</span>
            <span className="brand-badge">AI Assistant</span>
          </div>
        </div>

        {/* Left Side: Product / AI Showcase */}
        <AuthShowcase />

        {/* Right Side: Auth Form */}
        <main className="auth-card-wrapper">
          <AuthForm />
        </main>
      </div>
    </div>
  );
};

export default AuthScreen;
