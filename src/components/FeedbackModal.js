'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import posthog from 'posthog-js';
import { submitFeedback } from '@/app/actions';

const FEEDBACK_TYPES = [
  { key: 'bug', icon: '🐛', label: 'Bug' },
  { key: 'idea', icon: '💡', label: 'Idea' },
  { key: 'praise', icon: '❤️', label: 'Love it' },
];

export default function FeedbackModal({ isOpen, onClose }) {
  const pathname = usePathname();
  const [type, setType] = useState('idea');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit() {
    if (!message.trim() && type !== 'pulse') return;
    setIsSubmitting(true);
    try {
      await submitFeedback({
        type,
        rating: null,
        message: message.trim(),
        pagePath: pathname,
      });
      if (process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN && process.env.NEXT_PUBLIC_POSTHOG_HOST) {
        posthog.capture('feedback_submitted', { type, page_path: pathname });
      }
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setType('idea');
        setMessage('');
        onClose();
      }, 1500);
    } catch (err) {
      alert('Failed to submit feedback. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal" style={{ maxWidth: 440 }}>
        {submitted ? (
          <div style={{ textAlign: 'center', padding: '2rem 0' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>✅</div>
            <h3>Thanks for your feedback!</h3>
            <p className="text-sm text-muted" style={{ marginTop: '0.5rem' }}>
              Your input helps us improve MyPomo.
            </p>
          </div>
        ) : (
          <>
            <div className="modal-header">
              <h3 className="modal-title">💬 Send Feedback</h3>
              <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close modal">✕</button>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
              {FEEDBACK_TYPES.map(ft => (
                <button
                  key={ft.key}
                  type="button"
                  className={`btn ${type === ft.key ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                  onClick={() => setType(ft.key)}
                  style={{ flex: 1 }}
                >
                  {ft.icon} {ft.label}
                </button>
              ))}
            </div>

            <div className="form-group" style={{ marginBottom: '1.25rem' }}>
              <textarea
                className="input"
                rows={4}
                maxLength={2000}
                placeholder={
                  type === 'bug' ? 'What went wrong? Steps to reproduce…' :
                  type === 'idea' ? 'What feature or improvement would you like?' :
                  'What do you love about MyPomo?'
                }
                value={message}
                onChange={e => setMessage(e.target.value)}
                autoFocus
              />
              <span className="text-xs text-muted" style={{ marginTop: '0.25rem' }}>{message.length}/2000</span>
            </div>

            <button
              type="button"
              className="btn btn-primary w-full"
              onClick={handleSubmit}
              disabled={isSubmitting || !message.trim()}
            >
              {isSubmitting ? 'Sending...' : 'Submit Feedback'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
