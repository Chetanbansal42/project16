import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('interviewiq_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [aiStatus, setAiStatus] = useState({ configured: false, label: 'Checking AI status…' });

  useEffect(() => {
    let mounted = true;
    async function bootstrap() {
      try {
        const health = await api.get('/api/health');
        if (mounted && health.data?.ai) setAiStatus(health.data.ai);
      } catch {
        // ignore health check error on boot
      }

      const token = localStorage.getItem('interviewiq_token');
      if (!token) {
        if (mounted) setLoading(false);
        return;
      }
      try {
        const res = await api.get('/api/auth/me');
        if (mounted) {
          setUser(res.data.user);
          localStorage.setItem('interviewiq_user', JSON.stringify(res.data.user));
        }
      } catch {
        if (mounted) {
          setUser(null);
          localStorage.removeItem('interviewiq_token');
          localStorage.removeItem('interviewiq_user');
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  const saveSession = (token, nextUser) => {
    localStorage.setItem('interviewiq_token', token);
    localStorage.setItem('interviewiq_user', JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const logout = () => {
    localStorage.removeItem('interviewiq_token');
    localStorage.removeItem('interviewiq_user');
    setUser(null);
  };

  const refreshProfile = async () => {
    const res = await api.get('/api/auth/me');
    setUser(res.data.user);
    localStorage.setItem('interviewiq_user', JSON.stringify(res.data.user));
    return res.data.user;
  };

  return (
    <AuthContext.Provider value={{ user, loading, aiStatus, saveSession, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
