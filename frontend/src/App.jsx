import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import SiteLayout from './components/SiteLayout.jsx';
import Home from './pages/Home.jsx';
import UserLogin from './pages/UserLogin.jsx';
import AdminLogin from './pages/AdminLogin.jsx';
import Register from './pages/Register.jsx';
import UserDashboard from './pages/UserDashboard.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import { api, errorMessage } from './services/api.js';

export default function App() {
  const [account, setAccount] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const navigate = useNavigate();
  const isAdmin = account?.role === 'admin';
  const dashboard = isAdmin ? '/admin' : '/member';

  useEffect(() => {
    const controller = new AbortController();
    api.get('auth/me/', { signal: controller.signal })
      .then(({ data }) => setAccount(data))
      .catch(error => {
        if (!controller.signal.aborted && error.response?.status !== 403) setSessionError(errorMessage(error));
      })
      .finally(() => { if (!controller.signal.aborted) setCheckingSession(false); });
    return () => controller.abort();
  }, []);

  async function authenticate(endpoint, details) {
    await api.get('auth/csrf/');
    const { data } = await api.post(`auth/${endpoint}/`, details);
    setSessionError('');
    setAccount(data);
    navigate(data.role === 'admin' ? '/admin' : '/member', { replace: true });
  }

  async function signOut() {
    try {
      await api.post('auth/logout/');
      window.location.replace('/');
    } catch (error) {
      if (error.response?.status === 403) window.location.reload();
      else setSessionError(errorMessage(error));
    }
  }

  const redirect = <Navigate to={dashboard} replace />;
  return <SiteLayout account={account} checkingSession={checkingSession} signOut={signOut}>
    {sessionError && <p className="shell feedback error" role="alert">{sessionError}</p>}
    {checkingSession ? <main className="shell loading" role="status">Opening the library…</main> : <Routes>
      <Route path="/" element={<Home account={account} />} />
      <Route path="/catalogue" element={<Home account={account} catalogueOnly />} />
      <Route path="/login" element={account ? redirect : <UserLogin onSignIn={details => authenticate('login', details)} />} />
      <Route path="/admin/login" element={account ? redirect : <AdminLogin onSignIn={details => authenticate('admin-login', details)} />} />
      <Route path="/register" element={account ? redirect : <Register onRegister={details => authenticate('register', details)} />} />
      <Route path="/member" element={!account ? <Navigate to="/login" replace /> : isAdmin ? redirect : <UserDashboard account={account} />} />
      <Route path="/admin" element={!account ? <Navigate to="/admin/login" replace /> : isAdmin ? <AdminDashboard /> : redirect} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>}
  </SiteLayout>;
}
