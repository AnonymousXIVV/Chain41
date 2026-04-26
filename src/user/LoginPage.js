import React, { useState, useContext, useEffect } from 'react';
import { Navigate, useNavigate, useLocation } from 'react-router-dom';
import './App.css';
import { DataContext } from './contexts/DataContext';
import { getLead } from '../api';

const LoginPage = () => {
  const { currentUser, login, register, impersonateLead, platformSettingsState } = useContext(DataContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const searchParams = new URLSearchParams(location.search);
  const clientEmail = searchParams.get('clientEmail') || '';
  const clientName = searchParams.get('clientName') || '';
  const clientPwdEncoded = searchParams.get('clientPwd') || '';
  const autoLogin = searchParams.get('autoLogin') === '1';
  const impersonateLeadId = searchParams.get('impersonateLeadId') || '';

  useEffect(() => {
    setError('');
  }, [mode]);

  useEffect(() => {
    if (clientEmail) {
      setEmail(clientEmail);
      if (clientName) {
        setName(clientName);
      }
    }
  }, [clientEmail, clientName]);

  useEffect(() => {
    // For impersonation we MUST run regardless of whether a previous user is cached;
    // otherwise the admin's "Enter Lead Account" button would silently redirect to
    // whatever account was last logged in.
    if (!impersonateLeadId && !(autoLogin && clientEmail)) return;
    // If we're already hydrated as the impersonated lead, just go to the dashboard.
    // Without this, clicking "Enter Lead Account" for the same lead twice in a row
    // would leave the spinner on screen forever because performImpersonation never runs.
    if (currentUser && currentUser.id === impersonateLeadId) {
      try { sessionStorage.removeItem('chainiq_impersonate_lead'); } catch (_) {}
      navigate('/dashboard', { replace: true });
      return;
    }

    const readStashedLead = (idToMatch) => {
      try {
        const raw = sessionStorage.getItem('chainiq_impersonate_lead');
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!idToMatch || parsed?.id === idToMatch) return parsed;
        return null;
      } catch (_) {
        return null;
      }
    };

    const performImpersonation = async () => {
      setLoading(true);
      try {
        if (impersonateLeadId) {
          let lead = null;
          try {
            lead = await getLead(impersonateLeadId);
          } catch (apiErr) {
            console.warn('getLead API failed, using stashed lead:', apiErr);
          }
          if (!lead) lead = readStashedLead(impersonateLeadId);
          if (!lead) {
            // Last-ditch: fall back to a minimal lead object so admin can still enter.
            lead = { id: impersonateLeadId, name: 'Lead Account', email: '' };
          }
          impersonateLead(lead);
          try { sessionStorage.removeItem('chainiq_impersonate_lead'); } catch (_) {}
          navigate('/dashboard');
          return;
        }

        // Legacy autoLogin path: try password login, fall back to impersonation by email.
        let pwd = 'password123';
        if (clientPwdEncoded) {
          try { pwd = atob(decodeURIComponent(clientPwdEncoded)); } catch { pwd = 'password123'; }
        }
        try {
          await login(clientEmail, pwd);
          navigate('/dashboard');
          return;
        } catch {
          const { getLeadByEmail } = await import('../api');
          const lead = await getLeadByEmail(clientEmail);
          if (!lead) throw new Error('Lead not found for that email.');
          impersonateLead(lead);
          navigate('/dashboard');
        }
      } catch (impErr) {
        console.error('Impersonation failed:', impErr);
        setError('Unable to access lead account. Please try again from the CRM.');
        setLoading(false);
      }
    };

    performImpersonation();
  }, [autoLogin, clientEmail, clientPwdEncoded, clientName, impersonateLeadId, currentUser, login, impersonateLead, navigate]);

  if (currentUser && !impersonateLeadId && !(autoLogin && clientEmail)) {
    return <Navigate to="/dashboard" replace />;
  }

  if (impersonateLeadId || (autoLogin && clientEmail)) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0B0E11', color: '#EAECEF' }}>
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{
            width: 48, height: 48, border: '4px solid #2B3139', borderTopColor: '#F0B90B',
            borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 24px',
          }} />
          <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          {error ? (
            <div style={{ color: '#f6465d', marginTop: 16 }}>{error}</div>
          ) : (
            <p style={{ color: '#848E9C', fontSize: 15 }}>Accessing client account...</p>
          )}
        </div>
      </div>
    );
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ name, email, password });
      }
      navigate('/dashboard');
    } catch (loginError) {
      setError(loginError?.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '14px 16px',
    borderRadius: '8px',
    border: '1px solid #2B3139',
    background: '#1E2329',
    color: '#EAECEF',
    fontSize: 14,
    outline: 'none',
    boxSizing: 'border-box',
  };

  const labelStyle = { display: 'block', marginBottom: '16px' };
  const labelTextStyle = { display: 'block', marginBottom: '8px', color: '#848E9C', fontSize: 13 };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px', background: '#0B0E11', color: '#EAECEF' }}>
      <div style={{ width: '100%', maxWidth: '420px', background: '#161A1E', border: '1px solid #2B3139', borderRadius: '16px', padding: '36px', boxShadow: '0 20px 60px rgba(0,0,0,0.5)' }}>
        <div style={{ marginBottom: '28px', textAlign: 'center' }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: platformSettingsState.primaryColor || '#F0B90B', marginBottom: 4 }}>{platformSettingsState.platformName || 'Chain-IQ'}</div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#EAECEF', margin: 0 }}>
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </h2>
        </div>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', background: '#0B0E11', borderRadius: '8px', padding: '4px' }}>
          <button
            type="button"
            onClick={() => setMode('login')}
            style={{
              flex: 1, padding: '10px 16px', borderRadius: '6px', border: 'none',
              background: mode === 'login' ? '#F0B90B' : 'transparent',
              color: mode === 'login' ? '#0B0E11' : '#848E9C',
              cursor: 'pointer', fontWeight: 600, fontSize: 14,
            }}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode('signup')}
            style={{
              flex: 1, padding: '10px 16px', borderRadius: '6px', border: 'none',
              background: mode === 'signup' ? '#F0B90B' : 'transparent',
              color: mode === 'signup' ? '#0B0E11' : '#848E9C',
              cursor: 'pointer', fontWeight: 600, fontSize: 14,
            }}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <label style={labelStyle}>
              <span style={labelTextStyle}>Full Name</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                style={inputStyle}
                required={mode === 'signup'}
              />
            </label>
          )}

          <label style={labelStyle}>
            <span style={labelTextStyle}>Email Address</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="john.doe@example.com"
              style={inputStyle}
              required
            />
          </label>

          <label style={labelStyle}>
            <span style={labelTextStyle}>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              style={inputStyle}
              required
              autoComplete="current-password"
            />
          </label>

          {error && (
            <div style={{ marginBottom: '16px', padding: '12px 14px', borderRadius: '8px', background: 'rgba(246,70,93,0.15)', color: '#f6465d', border: '1px solid rgba(246,70,93,0.3)', fontSize: 14 }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '14px 16px', borderRadius: '8px', border: 'none',
              background: loading ? '#8a6b0e' : '#F0B90B',
              color: '#0B0E11', fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', fontSize: 15,
            }}
          >
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div style={{ marginTop: '20px', color: '#5E6673', fontSize: '0.875rem', textAlign: 'center', lineHeight: 1.6 }}>
          {mode === 'login'
            ? 'No account yet? Switch to Register above.'
            : 'Your account is created on the server with a secure password.'}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
