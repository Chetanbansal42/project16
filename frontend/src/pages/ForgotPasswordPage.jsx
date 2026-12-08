import { useState } from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import { api, getErrMsg } from '../lib/api';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const requestCode = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await api.post('/api/auth/forgot-password', { email });
      setMsg(res.data.message);
      if (res.data.demoResetCode) setDemoCode(res.data.demoResetCode);
      setStep(2);
    } catch (error) {
      setErr(getErrMsg(error));
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await api.post('/api/auth/reset-password', { email, code, newPassword });
      setMsg(res.data.message);
      setStep(3);
    } catch (error) {
      setErr(getErrMsg(error));
    }
  };

  return (
    <div className="min-h-screen iq-grid-bg flex items-center justify-center p-4">
      <div className="iq-glass w-full max-w-md rounded-2xl p-8">
        <div className="mb-6 flex justify-center">
          <Link to="/">
            <BrandLogo />
          </Link>
        </div>
        <h1 className="font-display text-2xl font-bold text-white text-center">Reset Password</h1>
        <p className="mt-1 text-center text-sm text-slate-400">Recover access to your account.</p>

        {err && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {err}
          </div>
        )}
        {msg && (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
            {msg}
            {demoCode && (
              <div className="mt-1 font-mono text-cyan-300">
                Dev Reset Code: <strong>{demoCode}</strong>
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <form onSubmit={requestCode} className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Account Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
              />
            </div>
            <button type="submit" className="iq-btn-primary w-full rounded-xl py-3 text-sm">
              Generate Reset Code
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={resetPassword} className="mt-5 space-y-4">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Reset Code</label>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Enter 8-char code"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2.5 font-mono text-sm text-white outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
              />
            </div>
            <button type="submit" className="iq-btn-primary w-full rounded-xl py-3 text-sm">
              Update Password
            </button>
          </form>
        )}

        {step === 3 && (
          <div className="mt-6 text-center">
            <Link to="/login" className="iq-btn-primary inline-block rounded-xl px-6 py-2.5 text-sm">
              Proceed to Login
            </Link>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-slate-400">
          <Link to="/login" className="text-cyan-400 hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
