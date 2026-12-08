import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useSeo } from '../hooks/useSeo';
import { supabase } from '../services/supabase';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useSeo({
    title: 'Admin Login | Jatin Kapoor Consulting',
    description: 'Administrator login.',
    noIndex: true,
  });

  useEffect(() => {
    if (sessionStorage.getItem('jk_local_admin_token')) {
      navigate('/admin');
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate('/admin');
    }).catch(() => {});
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const hasConfiguredSupabase = Boolean(import.meta.env.VITE_SUPABASE_ANON_KEY);
      if (hasConfiguredSupabase) {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (!authError && data.session) {
          navigate('/admin');
          return;
        }
        if (authError && !String(authError.message || '').toLowerCase().includes('fetch')) {
          throw authError;
        }
      }

      const localRes = await api.adminLocalLogin(email.trim(), password);
      sessionStorage.setItem('jk_local_admin_token', localRes.access_token);
      navigate('/admin');
    } catch (err: any) {
      setError(err.message || 'Invalid admin credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 460 }}>
        <div className="card" style={{ padding: 36 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <img src="/icons/shield.svg" alt="" className="icon-inline" />
            <h1 style={{ fontSize: '1.65rem', margin: 0 }}>Admin Portal</h1>
          </div>
          <p style={{ color: 'var(--slate-600)', marginBottom: 24 }}>
            Sign in with your Supabase Auth administrator account to manage bookings, services, calendar, and content.
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-email">Email</label>
              <input
                id="admin-email"
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="admin-password">Password</label>
              <input
                id="admin-password"
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
