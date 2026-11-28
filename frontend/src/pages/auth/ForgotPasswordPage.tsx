import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, CheckCircle2, Key } from 'lucide-react';
import { apiFetch } from '../../api/client';
import { Button } from '../../components/common/Button';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [devToken, setDevToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');

  const handleRequestToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg('');
    try {
      const res = await apiFetch<any>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      if (res.data?.devResetToken) {
        setDevToken(res.data.devResetToken);
        setStep('reset');
      }
      setMsg(res.message || 'Reset token generated');
    } catch (err: any) {
      setMsg(err.message || 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!devToken || !newPassword) return;
    setLoading(true);
    try {
      await apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: devToken, newPassword }),
      });
      alert('Password reset successfully! Please sign in with your new password.');
      window.location.href = '/login';
    } catch (err: any) {
      alert(err.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto py-8 px-4 text-xs space-y-5">
      <Link to="/login" className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-800">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
      </Link>

      <div className="text-center space-y-1">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Reset Password
        </h1>
        <p className="text-slate-500">Token-based recovery without external account risks</p>
      </div>

      {msg && (
        <div className="p-3 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-900 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800">
          {msg}
        </div>
      )}

      {step === 'request' ? (
        <form onSubmit={handleRequestToken} className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Account Email</label>
            <input
              type="email"
              placeholder="student@campusconnect.internal"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60"
              required
            />
          </div>

          <Button type="submit" size="md" variant="primary" loading={loading} className="w-full">
            Generate Reset Token
          </Button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm space-y-4">
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">Generated Dev Token</label>
            <input
              type="text"
              value={devToken || ''}
              readOnly
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 font-mono text-slate-500"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 dark:text-slate-300">New Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60"
              required
              minLength={6}
            />
          </div>

          <Button type="submit" size="md" variant="primary" loading={loading} className="w-full">
            Reset Password
          </Button>
        </form>
      )}
    </div>
  );
}
