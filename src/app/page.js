'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import posthog from 'posthog-js';
import AppShell from '@/components/AppShell';
import { getAnalyticsData, getPreferences, submitFeedback, dismissPulse } from '@/app/actions';

export default function DashboardPage() {
  const [stats, setStats]         = useState(null);
  const [categories, setCategories] = useState([]);
  const [todaySessions, setTodaySessions] = useState([]);
  const [weekBreakdown, setWeekBreakdown] = useState([]);
  const [greeting, setGreeting]   = useState('');

  // Micro-pulse state (server-driven)
  const [showPulse, setShowPulse] = useState(false);
  const [pulseRating, setPulseRating] = useState(null);
  const [pulseNote, setPulseNote] = useState('');
  const [pulseSubmitting, setPulseSubmitting] = useState(false);

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');

    async function loadData() {
      const [weeklyData, userPrefs] = await Promise.all([
        getAnalyticsData('week'),
        getPreferences(),
      ]);

      setCategories(weeklyData.categories);
      setStats(weeklyData.stats);

      // Should we show the micro-pulse?
      const totalSessions = weeklyData.stats?.totalSessions || 0;
      if (totalSessions >= 1 && totalSessions <= 2 && !userPrefs.pulseDismissed) {
        setShowPulse(true);
      }

      // Separate out today's sessions vs week breakdown
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      
      const todays = (weeklyData.sessions || [])
        .filter(s => s.endedAt && new Date(s.endedAt) >= todayStart);
      setTodaySessions(todays.slice(0, 5));

      // Build week breakdown by category
      const breakdownMap = {};
      (weeklyData.sessions || []).forEach(s => {
        if (!s.categoryId) return;
        if (!breakdownMap[s.categoryId]) breakdownMap[s.categoryId] = 0;
        breakdownMap[s.categoryId] += (s.actualDurationSeconds || 0);
      });
      const breakdown = (weeklyData.categories || [])
        .map(c => ({ ...c, minutes: Math.floor((breakdownMap[c.id] || 0) / 60) }))
        .filter(c => c.minutes > 0)
        .sort((a, b) => b.minutes - a.minutes);
        
      setWeekBreakdown(breakdown);
    }
    loadData();
  }, []);

  const formatTime = (mins) => {
    if (mins >= 60) return `${(mins / 60).toFixed(1)}h`;
    return `${mins}m`;
  };

  async function handlePulseSubmit(rating) {
    setPulseSubmitting(true);
    try {
      await submitFeedback({
        type: 'pulse',
        rating,
        message: pulseNote.trim() || '',
        pagePath: '/',
      });
      await dismissPulse();
      if (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
        posthog.capture('feedback_submitted', { type: 'pulse', rating, page_path: '/' });
      }
      setShowPulse(false);
    } catch (err) {
      console.error('Pulse submit failed:', err);
    } finally {
      setPulseSubmitting(false);
    }
  }

  async function handlePulseDismiss() {
    setShowPulse(false);
    try {
      await dismissPulse();
    } catch (err) {
      console.error('Pulse dismiss failed:', err);
    }
  }

  function handleQuickstartClick(durationMinutes) {
    if (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
      posthog.capture('onboarding_quickstart_clicked', { duration_minutes: durationMinutes });
    }
  }

  const isFirstTimeUser = stats && stats.totalSessions === 0;

  return (
    <AppShell>
      {/* Header */}
      <div className="page-header">
        <div>
          <p className="text-muted text-sm" style={{ marginBottom: '0.25rem' }}>
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1 className="page-title">{greeting} 👋</h1>
          <p className="page-subtitle">What will you focus on today?</p>
        </div>
        {!isFirstTimeUser && (
          <Link href="/timer" id="start-session-btn" className="btn btn-primary btn-lg">
            <span>⏱️</span> Start Focus Session
          </Link>
        )}
      </div>

      {/* ── Micro-Pulse Banner (Post-first-session) ──────────────────────── */}
      {showPulse && !isFirstTimeUser && (
        <div className="card" style={{
          marginBottom: '1.5rem',
          background: 'linear-gradient(135deg, rgba(34,197,94,0.08), rgba(124,90,240,0.08))',
          border: '1px solid rgba(34,197,94,0.2)',
          padding: '1.25rem 1.5rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
            <span style={{ fontSize: '0.9375rem' }}>
              🎉 <strong>Congrats on finishing your session!</strong> How did MyPomo feel?
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button
                className={`btn ${pulseRating === 'up' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                onClick={() => setPulseRating('up')}
                disabled={pulseSubmitting}
              >👍 Smooth</button>
              <button
                className={`btn ${pulseRating === 'down' ? 'btn-danger' : 'btn-secondary'} btn-sm`}
                onClick={() => setPulseRating('down')}
                disabled={pulseSubmitting}
              >👎 Needs work</button>
              <button className="btn btn-ghost btn-sm" onClick={handlePulseDismiss} disabled={pulseSubmitting}>
                Dismiss
              </button>
            </div>
          </div>
          {pulseRating && (
            <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <input
                type="text"
                className="input"
                placeholder="Optional note… press Send to submit"
                value={pulseNote}
                onChange={e => setPulseNote(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handlePulseSubmit(pulseRating)}
                maxLength={200}
                style={{ flex: 1 }}
              />
              <button
                className="btn btn-primary btn-sm"
                onClick={() => handlePulseSubmit(pulseRating)}
                disabled={pulseSubmitting}
              >
                {pulseSubmitting ? 'Sending...' : 'Send'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Loading State ────────────────────────────────────────────────── */}
      {!stats ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <p className="text-muted">Loading your dashboard...</p>
        </div>
      ) : isFirstTimeUser ? (
        <div style={{ maxWidth: 640, margin: '0 auto' }}>
          <div className="card" style={{
            textAlign: 'center',
            padding: '3rem 2.5rem',
            background: 'linear-gradient(135deg, rgba(124,90,240,0.12) 0%, rgba(34,197,94,0.08) 100%)',
            border: '1px solid rgba(124,90,240,0.25)',
          }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🍅</div>
            <h2 style={{ marginBottom: '0.5rem' }}>Welcome to MyPomo!</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem', fontSize: '1.0625rem' }}>
              Ready for your first focus sprint?
            </p>

            <div style={{
              display: 'flex', flexDirection: 'column', gap: '1rem',
              textAlign: 'left', marginBottom: '2rem',
              padding: '1.25rem 1.5rem',
              background: 'rgba(255,255,255,0.03)',
              borderRadius: 'var(--radius-md)',
            }}>
              {[
                { step: '1', icon: '🎯', text: 'Pick a category & set your goal' },
                { step: '2', icon: '⏱️', text: 'Focus deeply during the sprint' },
                { step: '3', icon: '📝', text: 'Log your reflection & track progress' },
              ].map(item => (
                <div key={item.step} style={{ display: 'flex', alignItems: 'center', gap: '0.875rem' }}>
                  <span style={{
                    width: 28, height: 28, borderRadius: '50%',
                    background: 'var(--accent-primary)', color: 'white',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.8125rem', fontWeight: 700, flexShrink: 0,
                  }}>{item.step}</span>
                  <span style={{ fontSize: '0.9375rem' }}>
                    <span style={{ marginRight: '0.5rem' }}>{item.icon}</span>
                    {item.text}
                  </span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <Link
                href="/timer?quickstart=true"
                className="btn btn-primary btn-lg w-full"
                onClick={() => handleQuickstartClick(5)}
              >
                ⚡ Try a 5-Min Quick Sprint
              </Link>
              <Link
                href="/timer"
                className="btn btn-secondary btn-lg w-full"
                onClick={() => handleQuickstartClick(25)}
              >
                ⏱️ Start Standard Session (25m)
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Stats Row */}
          {stats && (
            <div className="grid-4" style={{ marginBottom: '2rem' }}>
              <div className="stat-card">
                <span className="stat-label">Today's Focus</span>
                <span className="stat-value mono">{stats.todayMinutes}m</span>
                <span className="stat-sub">{stats.todaySessions} sessions</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">This Week</span>
                <span className="stat-value mono">{stats.weekHours}h</span>
                <span className="stat-sub">focused time</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">All Time</span>
                <span className="stat-value mono">{stats.totalHours}h</span>
                <span className="stat-sub">{stats.totalSessions} sessions total</span>
              </div>
            </div>
          )}

          {/* Main Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '1.5rem' }}>
            {/* Left column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Recent Sessions */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3>📋 Recent Sessions</h3>
                  <Link href="/sessions" className="btn btn-ghost btn-sm">View all →</Link>
                </div>
                {todaySessions.length === 0 ? (
                  <div className="empty-state">
                    <div className="empty-state-icon">🍅</div>
                    <p>No sessions today yet. Start your first one!</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {todaySessions.map(session => {
                      const cat = session.category;
                      const mins = Math.floor(session.actualDurationSeconds / 60);
                      return (
                        <div key={session.id} id={`session-card-${session.id}`}
                          style={{
                            display: 'flex', alignItems: 'center', gap: '1rem',
                            padding: '0.875rem 1rem',
                            background: 'var(--bg-elevated)',
                            borderRadius: 'var(--radius-md)',
                            borderLeft: `3px solid ${cat?.color || 'var(--accent-primary)'}`,
                          }}>
                          <span style={{ fontSize: '1.25rem' }}>{cat?.icon || '🍅'}</span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div className="truncate" style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                              {session.goal?.text || 'Untitled session'}
                            </div>
                            <div className="text-xs text-muted">{cat?.name} · {mins}m</div>
                          </div>
                          <div style={{ textAlign: 'right', flexShrink: 0 }}>
                            <div className="text-xs" style={{ color: session.goal?.achieved ? 'var(--success)' : 'var(--text-muted)' }}>
                              {session.goal?.achieved === true ? '✅' : session.goal?.achieved === false ? '❌' : '—'}
                            </div>
                            <div className="text-xs text-muted">
                              {new Date(session.endedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* Quick Start */}
              <div className="card" style={{
                background: 'linear-gradient(135deg, rgba(124,90,240,0.15) 0%, rgba(164,139,250,0.08) 100%)',
                border: '1px solid rgba(124,90,240,0.25)',
                textAlign: 'center',
              }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>🍅</div>
                <h3 style={{ marginBottom: '0.5rem' }}>Ready to focus?</h3>
                <p className="text-sm" style={{ marginBottom: '1.25rem' }}>
                  Set your intention, pick a category, and get into flow.
                </p>
                <Link href="/timer" id="quick-start-btn" className="btn btn-primary w-full">
                  ▶ Start Session
                </Link>
              </div>

              {/* Weekly Breakdown */}
              <div className="card">
                <h3 style={{ marginBottom: '1.25rem' }}>📊 This Week</h3>
                {weekBreakdown.length === 0 ? (
                  <p className="text-sm text-muted text-center" style={{ padding: '1rem' }}>
                    Complete sessions to see your breakdown
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                    {weekBreakdown.map(cat => {
                      const totalWeekMins = weekBreakdown.reduce((a, c) => a + c.minutes, 0);
                      const pct = totalWeekMins > 0 ? Math.round((cat.minutes / totalWeekMins) * 100) : 0;
                      return (
                        <div key={cat.id}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="flex items-center gap-2 text-sm">
                              <span>{cat.icon}</span> {cat.name}
                            </span>
                            <span className="text-sm" style={{ color: cat.color, fontWeight: 600 }}>
                              {formatTime(cat.minutes)}
                            </span>
                          </div>
                          <div className="progress-bar">
                            <div className="progress-fill" style={{ width: `${pct}%`, background: cat.color }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
