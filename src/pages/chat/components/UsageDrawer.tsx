import React, { useState, useEffect } from 'react';
import {
  getUsageSummaryApi,
  type UsageSummaryData,
  type UsageRecentLog,
  type TokenOperation,
} from '../../../api/usage';
import {
  BarChartIcon,
  XIcon,
  RefreshCwIcon,
  LoaderIcon,
  AlertCircleIcon,
  DatabaseIcon,
  MessageSquareIcon,
  ZapIcon,
  SparklesIcon,
} from '../../../components/Icons';

interface UsageDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const PERIOD_OPTIONS = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
] as const;

function formatUsd(cost: number): string {
  if (!cost || cost <= 0) return '$0.00';
  if (cost < 0.005) return '< $0.01';
  if (cost < 1) return `$${cost.toFixed(3)}`;
  return `$${cost.toFixed(2)}`;
}

function tokensToWords(tokens: number): number {
  if (!tokens || tokens <= 0) return 0;
  return Math.max(1, Math.round(tokens * 0.75));
}

function formatWordsLabel(tokens: number): string {
  const words = tokensToWords(tokens);
  if (words === 0) return '0 words';
  if (words >= 1_000_000) return `~${(words / 1_000_000).toFixed(1)}M words`;
  if (words >= 10_000) return `~${(words / 1_000).toFixed(1)}k words`;
  return `~${words.toLocaleString()} words`;
}

function formatPagesLabel(tokens: number): string {
  const words = tokensToWords(tokens);
  if (words === 0) return '0 pages';
  const pages = Math.max(1, Math.round(words / 500));
  return `~${pages.toLocaleString()} ${pages === 1 ? 'page' : 'pages'}`;
}

function formatRelativeTime(isoDate: string): string {
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(isoDate).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function getLogPresentation(log: UsageRecentLog): {
  title: string;
  detail: string;
  isFreeCache: boolean;
} {
  if (log.operation === 'CHAT_GENERATION' && log.cacheHit !== 'MISS') {
    return {
      title: 'Instant cached answer',
      detail:
        log.cacheHit === 'EXACT'
          ? 'Exact repeat question — answered at zero AI cost'
          : 'Similar question matched — answered at zero AI cost',
      isFreeCache: true,
    };
  }

  if (log.operation === 'CHAT_GENERATION') {
    const outputTokens = log.candidatesTokens + log.thoughtsTokens;
    return {
      title: 'Answered your question',
      detail: `${formatWordsLabel(log.promptTokens)} read · ${formatWordsLabel(outputTokens)} written`,
      isFreeCache: false,
    };
  }

  if (log.operation === 'EMBED_DOCUMENT') {
    return {
      title: 'Indexed an uploaded file',
      detail: `${formatWordsLabel(log.totalTokens)} processed for search`,
      isFreeCache: false,
    };
  }

  if (log.operation === 'QUERY_REWRITE') {
    return {
      title: 'Understood follow-up question',
      detail: `${formatWordsLabel(log.totalTokens)} processed`,
      isFreeCache: false,
    };
  }

  return {
    title: 'Searched your documents',
    detail: `${formatWordsLabel(log.totalTokens)} matched`,
    isFreeCache: false,
  };
}

export const UsageDrawer: React.FC<UsageDrawerProps> = ({ isOpen, onClose }) => {
  const [days, setDays] = useState<number>(30);
  const [fetchTick, setFetchTick] = useState<number>(0);
  const [summary, setSummary] = useState<UsageSummaryData | null>(null);
  const [loadedSignature, setLoadedSignature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const currentSignature = `${days}-${fetchTick}`;
  const isLoading = isOpen && loadedSignature !== currentSignature;

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    const signature = `${days}-${fetchTick}`;

    getUsageSummaryApi(days)
      .then((res) => {
        if (cancelled) return;
        if (res.success && res.data) {
          setSummary(res.data);
          setError(null);
        } else {
          setError(res.message || 'Unable to load usage summary.');
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : 'Unable to load usage summary right now.'
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoadedSignature(signature);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, days, fetchTick]);

  const handleRefresh = () => {
    setError(null);
    setFetchTick((prev) => prev + 1);
  };

  const handlePeriodChange = (nextDays: number) => {
    setError(null);
    if (nextDays === days) {
      setFetchTick((prev) => prev + 1);
    } else {
      setDays(nextDays);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const getOperationStats = (ops: TokenOperation[]) => {
    const matching = (summary?.byOperation || []).filter((item) =>
      ops.includes(item.operation)
    );
    return matching.reduce(
      (acc, item) => ({
        totalTokens: acc.totalTokens + item.totalTokens,
        promptTokens: acc.promptTokens + item.promptTokens,
        outputTokens: acc.outputTokens + item.candidatesTokens + item.thoughtsTokens,
        estimatedCostUsd: acc.estimatedCostUsd + item.estimatedCostUsd,
        requestCount: acc.requestCount + item.requestCount,
      }),
      {
        totalTokens: 0,
        promptTokens: 0,
        outputTokens: 0,
        estimatedCostUsd: 0,
        requestCount: 0,
      }
    );
  };

  const totalTokens = summary?.totals.totalTokens ?? 0;
  const totalQuestions =
    (summary?.cacheStats.miss ?? 0) +
    (summary?.cacheStats.exact ?? 0) +
    (summary?.cacheStats.semantic ?? 0);
  const freeCachedAnswers =
    (summary?.cacheStats.exact ?? 0) + (summary?.cacheStats.semantic ?? 0);
  const cacheSavePercent =
    totalQuestions > 0 ? Math.round((freeCachedAnswers / totalQuestions) * 100) : 0;

  const chatStats = getOperationStats(['CHAT_GENERATION']);
  const docStats = getOperationStats(['EMBED_DOCUMENT']);
  const searchStats = getOperationStats(['EMBED_QUERY', 'QUERY_REWRITE']);

  const breakdownCategories = [
    {
      key: 'chat',
      label: 'Answering Your Questions',
      subtitle:
        chatStats.requestCount > 0
          ? `Read ${formatWordsLabel(chatStats.promptTokens)} · Wrote ${formatWordsLabel(chatStats.outputTokens)}`
          : 'Reading relevant excerpts and writing answers',
      icon: <MessageSquareIcon size={15} />,
      accentClass: 'purple',
      ...chatStats,
    },
    {
      key: 'docs',
      label: 'Reading & Indexing Files',
      subtitle: 'One-time scan when you upload PDFs or code',
      icon: <DatabaseIcon size={15} />,
      accentClass: 'cyan',
      ...docStats,
    },
    {
      key: 'search',
      label: 'Smart Search & Follow-ups',
      subtitle: 'Understanding context and matching your files',
      icon: <SparklesIcon size={15} />,
      accentClass: 'emerald',
      ...searchStats,
    },
  ];

  return (
    <>
      {isOpen && (
        <div
          className="usage-drawer-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`usage-drawer ${isOpen ? 'open' : ''}`}
        aria-label="Your AI Usage Summary"
        aria-hidden={!isOpen}
      >
        {/* Drawer Header */}
        <div className="usage-drawer-header">
          <div className="usage-drawer-title-group">
            <div className="usage-drawer-icon">
              <BarChartIcon size={18} />
            </div>
            <div>
              <h2>Your AI Usage</h2>
              <p>Plain-English summary of activity & cost</p>
            </div>
          </div>

          <div className="usage-drawer-header-actions">
            <button
              type="button"
              className="usage-icon-btn"
              onClick={handleRefresh}
              disabled={isLoading}
              title="Refresh usage"
              aria-label="Refresh usage"
            >
              <RefreshCwIcon size={15} className={isLoading ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              className="usage-icon-btn"
              onClick={onClose}
              title="Close usage drawer"
              aria-label="Close usage drawer"
            >
              <XIcon size={17} />
            </button>
          </div>
        </div>

        {/* Period Switcher */}
        <div className="usage-period-bar" role="group" aria-label="Usage time range">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.days}
              type="button"
              className={`usage-period-btn ${days === opt.days ? 'active' : ''}`}
              onClick={() => handlePeriodChange(opt.days)}
            >
              Last {opt.label}
            </button>
          ))}
        </div>

        {/* Drawer Scrollable Body */}
        <div className="usage-drawer-body">
          {error && (
            <div className="alert alert-error usage-error-box" role="alert">
              <AlertCircleIcon size={17} />
              <span>{error}</span>
            </div>
          )}

          {isLoading && !summary ? (
            <div className="usage-loading-state">
              <LoaderIcon size={22} className="text-accent" />
              <span>Calculating your usage...</span>
            </div>
          ) : summary && summary.totals.requestCount === 0 ? (
            <div className="usage-empty-state">
              <div className="usage-empty-icon">
                <BarChartIcon size={26} />
              </div>
              <h3>No activity in the last {days} days</h3>
              <p>
                Upload a document or ask a question in chat to see how much text was read,
                what was answered from cache for free, and your estimated cost.
              </p>
            </div>
          ) : summary ? (
            <>
              {/* Headline Summary Cards */}
              <div className="usage-stats-grid">
                <div
                  className="usage-stat-card highlight"
                  title={`Exact estimate: $${summary.totals.estimatedCostUsd.toFixed(6)}`}
                >
                  <span className="usage-stat-label">Estimated Cost</span>
                  <strong className="usage-stat-value">
                    {formatUsd(summary.totals.estimatedCostUsd)}
                  </strong>
                  <span className="usage-stat-hint">
                    Based on standard Gemini rates
                  </span>
                </div>

                <div className="usage-stat-card">
                  <span className="usage-stat-label">Text Processed</span>
                  <strong className="usage-stat-value">
                    {formatPagesLabel(totalTokens)}
                  </strong>
                  <span className="usage-stat-hint">
                    {formatWordsLabel(totalTokens)} ({totalTokens.toLocaleString()} tokens)
                  </span>
                </div>

                <div className="usage-stat-card">
                  <span className="usage-stat-label">Questions Answered</span>
                  <strong className="usage-stat-value">
                    {totalQuestions.toLocaleString()}
                  </strong>
                  <span className="usage-stat-hint">
                    {summary.cacheStats.miss} new · {freeCachedAnswers} repeated
                  </span>
                </div>

                <div className="usage-stat-card">
                  <span className="usage-stat-label">Free Instant Replies</span>
                  <strong className="usage-stat-value usage-emerald">
                    {freeCachedAnswers.toLocaleString()}
                    {totalQuestions > 0 ? ` (${cacheSavePercent}%)` : ''}
                  </strong>
                  <span className="usage-stat-hint">
                    Saved by smart cache ($0.00)
                  </span>
                </div>
              </div>

              {/* Layman Explainer Note */}
              <div className="usage-explainer-box">
                <ZapIcon size={15} className="usage-explainer-icon" />
                <p>
                  AI reads and writes in small word-pieces called <strong>tokens</strong>{' '}
                  (about 1,000 tokens ≈ 750 words or ~1.5 pages). Similar repeat questions
                  are served instantly from cache at no cost.
                </p>
              </div>

              {/* Plain-English Breakdown */}
              <section className="usage-section">
                <h3 className="usage-section-title">Where your usage went</h3>
                <div className="usage-breakdown-list">
                  {breakdownCategories.map((cat) => {
                    const pct =
                      totalTokens > 0
                        ? Math.round((cat.totalTokens / totalTokens) * 100)
                        : 0;
                    return (
                      <div key={cat.key} className="usage-breakdown-card">
                        <div className="usage-breakdown-top">
                          <div className="usage-breakdown-name-row">
                            <span className={`usage-cat-icon ${cat.accentClass}`}>
                              {cat.icon}
                            </span>
                            <div>
                              <div className="usage-cat-label">{cat.label}</div>
                              <div className="usage-cat-sub">{cat.subtitle}</div>
                            </div>
                          </div>
                          <div className="usage-cat-cost">
                            <strong>{formatUsd(cat.estimatedCostUsd)}</strong>
                            <span>{pct}%</span>
                          </div>
                        </div>

                        <div className="usage-bar-track">
                          <div
                            className={`usage-bar-fill ${cat.accentClass}`}
                            style={{ width: `${Math.max(pct, cat.totalTokens > 0 ? 4 : 0)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Recent Activity */}
              {summary.recentLogs.length > 0 && (
                <section className="usage-section">
                  <h3 className="usage-section-title">Recent activity</h3>
                  <ul className="usage-activity-list">
                    {summary.recentLogs.map((log) => {
                      const info = getLogPresentation(log);
                      return (
                        <li key={log.id} className="usage-activity-item">
                          <div className="usage-activity-main">
                            <div className="usage-activity-title-row">
                              <span className="usage-activity-title">{info.title}</span>
                              <span className="usage-activity-time">
                                {formatRelativeTime(log.createdAt)}
                              </span>
                            </div>
                            <div className="usage-activity-detail">{info.detail}</div>
                          </div>
                          <span
                            className={`usage-activity-cost-pill ${
                              info.isFreeCache ? 'free' : ''
                            }`}
                            title={`Exact cost: $${log.estimatedCostUsd.toFixed(6)}`}
                          >
                            {info.isFreeCache ? 'Free' : formatUsd(log.estimatedCostUsd)}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </>
          ) : null}
        </div>
      </aside>
    </>
  );
};

export default UsageDrawer;
