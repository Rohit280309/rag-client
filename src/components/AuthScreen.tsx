import React, { useState } from 'react';
import { useAuth } from '../context/useAuth';
import { ApiError } from '../api/api';


import {
  BrainIcon,
  SparklesIcon,
  MailIcon,
  LockIcon,
  UserIcon,
  EyeIcon,
  EyeOffIcon,
  ArrowRightIcon,
  AlertCircleIcon,
  LoaderIcon,
  DatabaseIcon,
  ZapIcon,
  ShieldIcon,
} from './Icons';

type AuthMode = 'login' | 'signup';

export const AuthScreen: React.FC = () => {
  const { login, signup } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // States
  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const switchMode = (newMode: AuthMode) => {
    setMode(newMode);
    setGeneralError(null);
    setFieldErrors({});
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = 'Please enter a valid email address';
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }

    if (mode === 'signup') {
      if (name.trim() && name.trim().length < 2) {
        errors.name = 'Name must be at least 2 characters';
      }
      if (confirmPassword && confirmPassword !== password) {
        errors.confirmPassword = 'Passwords do not match';
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
      } else {
        await signup({
          email: email.trim(),
          password,
          name: name.trim() ? name.trim() : undefined,
        });
      }
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        if (err.errors) {
          setFieldErrors(err.errors);
        }
        setGeneralError(err.message || 'Authentication failed');
      } else if (err instanceof Error) {
        setGeneralError(err.message);
      } else {
        setGeneralError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <div className="auth-page">
      {/* Dynamic Background Glows */}
      <div className="ambient-glow glow-top-left" />
      <div className="ambient-glow glow-bottom-right" />
      <div className="ambient-grid" />

      <div className="auth-container">
        {/* Left Side: Product / AI Showcase */}
        <aside className="auth-showcase">
          <div className="showcase-brand">
            <div className="brand-logo-glow">
              <BrainIcon size={28} className="text-accent" />
            </div>
            <div className="brand-text">
              <span className="brand-title">CogniRAG</span>
              <span className="brand-badge">AI Assistant</span>
            </div>
          </div>

          <div className="showcase-hero">
            <div className="hero-pill">
              <SparklesIcon size={14} />
              <span>Retrieval-Augmented Chat Intelligence</span>
            </div>
            <h1 className="showcase-heading">
              Talk to your documents with <span className="gradient-text">semantic precision.</span>
            </h1>
            <p className="showcase-subtext">
              Connect your vector stores, upload documents, and get real-time grounded answers with transparent citations.
            </p>
          </div>

          <div className="feature-cards">
            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <DatabaseIcon size={18} />
              </div>
              <div className="feature-info">
                <h4>Multi-Source Knowledge Ingestion</h4>
                <p>Chat seamlessly with PDFs, text corpora, and real-time knowledge bases.</p>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <ZapIcon size={18} />
              </div>
              <div className="feature-info">
                <h4>High-Speed Vector Search</h4>
                <p>Millisecond latency vector retrieval powered by modern embeddings.</p>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon-wrapper">
                <ShieldIcon size={18} />
              </div>
              <div className="feature-info">
                <h4>Secure & Isolated Workspaces</h4>
                <p>Full enterprise token authentication with rate-limiting and session guard.</p>
              </div>
            </div>
          </div>

          <div className="showcase-footer">
            <div className="status-indicator">
              <span className="status-dot pulsating" />
              <span>API Gateway • Port 5000 Active</span>
            </div>
          </div>
        </aside>

        {/* Right Side: Auth Form */}
        <main className="auth-card-wrapper">
          <div className="auth-card">
            {/* Mode Switcher Tabs */}
            <div className="auth-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
                onClick={() => switchMode('login')}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
                onClick={() => switchMode('signup')}
              >
                Create Account
              </button>
            </div>

            <div className="auth-header">
              <h2>{mode === 'login' ? 'Welcome back' : 'Get started with CogniRAG'}</h2>
              <p>
                {mode === 'login'
                  ? 'Enter your credentials to access your RAG workspaces'
                  : 'Start querying your knowledge base with AI'}
              </p>
            </div>

            {/* General Alert */}
            {generalError && (
              <div className="alert alert-error" role="alert">
                <AlertCircleIcon size={18} />
                <span>{generalError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              {/* Name field (signup only) */}
              {mode === 'signup' && (
                <div className="form-group">
                  <label htmlFor="auth-name">Full Name</label>
                  <div className={`input-wrapper ${fieldErrors.name ? 'input-error' : ''}`}>
                    <UserIcon size={18} className="input-icon" />
                    <input
                      id="auth-name"
                      type="text"
                      placeholder="e.g. Alex Morgan"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={submitting}
                      autoComplete="name"
                    />
                  </div>
                  {fieldErrors.name && <span className="field-error-text">{fieldErrors.name}</span>}
                </div>
              )}

              {/* Email field */}
              <div className="form-group">
                <label htmlFor="auth-email">Email Address</label>
                <div className={`input-wrapper ${fieldErrors.email ? 'input-error' : ''}`}>
                  <MailIcon size={18} className="input-icon" />
                  <input
                    id="auth-email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={submitting}
                    autoComplete="email"
                    required
                  />
                </div>
                {fieldErrors.email && <span className="field-error-text">{fieldErrors.email}</span>}
              </div>

              {/* Password field */}
              <div className="form-group">
                <div className="label-row">
                  <label htmlFor="auth-password">Password</label>
                  {mode === 'login' && (
                    <span className="forgot-note">Min 6 characters</span>
                  )}
                </div>
                <div className={`input-wrapper ${fieldErrors.password ? 'input-error' : ''}`}>
                  <LockIcon size={18} className="input-icon" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
                  </button>
                </div>
                {fieldErrors.password && <span className="field-error-text">{fieldErrors.password}</span>}
              </div>

              {/* Confirm Password (signup only) */}
              {mode === 'signup' && (
                <div className="form-group">
                  <label htmlFor="auth-confirm-password">Confirm Password</label>
                  <div className={`input-wrapper ${fieldErrors.confirmPassword ? 'input-error' : ''}`}>
                    <LockIcon size={18} className="input-icon" />
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      disabled={submitting}
                      autoComplete="new-password"
                    />
                  </div>
                  {fieldErrors.confirmPassword && (
                    <span className="field-error-text">{fieldErrors.confirmPassword}</span>
                  )}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                className="submit-btn"
                disabled={submitting}
                id="auth-submit-button"
              >
                {submitting ? (
                  <>
                    <LoaderIcon size={18} />
                    <span>{mode === 'login' ? 'Signing in...' : 'Creating account...'}</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Sign In to Workspace' : 'Create My Account'}</span>
                    <ArrowRightIcon size={18} />
                  </>
                )}
              </button>
            </form>

            {/* Footer toggle note */}
            <div className="auth-footer-note">
              {mode === 'login' ? (
                <p>
                  Don't have an account yet?{' '}
                  <button type="button" className="link-button" onClick={() => switchMode('signup')}>
                    Sign up for free
                  </button>
                </p>
              ) : (
                <p>
                  Already have an account?{' '}
                  <button type="button" className="link-button" onClick={() => switchMode('login')}>
                    Sign in here
                  </button>
                </p>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};
