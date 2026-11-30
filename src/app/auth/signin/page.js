'use client';

import { signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import posthog from 'posthog-js';

function SignInContent() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  function handleSignIn() {
    if (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
      posthog.capture('authentication_started', { authentication_method: 'google' });
    }
    signIn('google', { callbackUrl: '/' });
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg-default)', padding: '2rem'
    }}>
      <div className="card" style={{ maxWidth: 400, width: '100%', textAlign: 'center', padding: '3rem 2rem' }}>
        <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🍅</div>
        <h1 style={{ marginBottom: '0.25rem', fontWeight: 800 }}>MyPomo</h1>
        <p className="text-muted" style={{ marginBottom: '1.5rem', fontWeight: 500, letterSpacing: '0.02em' }}>
          Your personal focus Journal
        </p>

        <div style={{
          display: 'flex', flexDirection: 'column', gap: '0.625rem',
          marginBottom: '2rem', textAlign: 'left',
          padding: '1rem 1.25rem',
          background: 'rgba(124,90,240,0.06)',
          borderRadius: 'var(--radius-md)',
          border: '1px solid rgba(124,90,240,0.15)',
        }}>
          {[
            { icon: '🎯', text: 'Set an intention before every sprint' },
            { icon: '⏱️', text: 'Focus distraction-free with ambient audio' },
            { icon: '📝', text: 'Reflect & track where your hours actually go' },
          ].map(item => (
            <div key={item.icon} style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', fontSize: '0.875rem' }}>
              <span style={{ fontSize: '1.125rem' }}>{item.icon}</span>
              <span style={{ color: 'var(--text-secondary)' }}>{item.text}</span>
            </div>
          ))}
        </div>

        {error && (
          <div style={{
            background: 'var(--danger)', color: 'white',
            padding: '0.75rem', borderRadius: 'var(--radius-sm)',
            marginBottom: '1.5rem', fontSize: '0.875rem'
          }}>
            Authentication failed. Please try again.
          </div>
        )}

        <button
          className="btn btn-primary btn-lg w-full"
          style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.75rem' }}
          onClick={handleSignIn}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
          </svg>
          Continue with Google
        </button>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <SignInContent />
    </Suspense>
  );
}
