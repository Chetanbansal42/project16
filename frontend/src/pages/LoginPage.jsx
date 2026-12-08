import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Mail, Lock } from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { api, getErrMsg } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { saveSession } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/api/auth/login', { email, password });
      saveSession(res.data.token, res.data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(getErrMsg(err, 'Login failed.'));
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role) => {
    if (role === 'admin') {
      setEmail('admin@interviewiq.ai');
      setPassword('Admin@123');
    } else {
      setEmail('demo@interviewiq.ai');
      setPassword('Demo@123');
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
        <h1 className="font-display text-2xl font-bold text-white text-center">Welcome Back</h1>
        <p className="mt-1 text-center text-sm text-slate-400">Sign in to continue your interview prep.</p>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => fillDemo('user')}
            className="rounded-xl border border-blue-500/30 bg-blue-500/10 py-2 text-xs font-semibold text-blue-300 hover:bg-blue-500/20"
          >
            Fill Demo User
          </button>
          <button
            type="button"
            onClick={() => fillDemo('admin')}
            className="rounded-xl border border-violet-500/30 bg-violet-500/10 py-2 text-xs font-semibold text-violet-300 hover:bg-violet-500/20"
          >
            Fill Demo Admin
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Email</label>
            <div className="relative mt-1.5">
              <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="demo@interviewiq.ai"
                className="w-full rounded-xl border border-white/10 bg-[#090D18]/80 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Password</label>
              <Link to="/forgot-password" className="text-xs text-cyan-400 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative mt-1.5">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/10 bg-[#090D18]/80 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="iq-btn-primary w-full rounded-xl py-3 text-sm inline-flex items-center justify-center gap-2"
          >
            <LogIn className="h-4 w-4" />
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          New to INTERVIEWIQ?{' '}
          <Link to="/register" className="font-semibold text-cyan-400 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
