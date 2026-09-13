import React from 'react';
import { AuthShowcase } from './components/AuthShowcase';
import { AuthForm } from './components/AuthForm';

export const AuthScreen: React.FC = () => {
  return (
    <div className="auth-page">
      {/* Dynamic Background Glows */}
      <div className="ambient-glow glow-top-left" />
      <div className="ambient-glow glow-bottom-right" />
      <div className="ambient-grid" />

      <div className="auth-container">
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
