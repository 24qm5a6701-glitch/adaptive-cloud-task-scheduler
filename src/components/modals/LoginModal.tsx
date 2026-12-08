import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useScheduler } from '../../context/SchedulerContext';
import {
  X,
  Lock,
  User,
  Mail,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight
} from 'lucide-react';

export const LoginModal: React.FC = () => {
  const {
    isLoginModalOpen,
    closeLoginModal,
    authModalMode,
    setAuthModalMode,
    signIn,
    register,
  } = useAuth();
  const { setActiveTab } = useScheduler();

  // Mode: 'signin' | 'register'
  const [mode, setMode] = useState<'signin' | 'register'>('signin');

  // Sign In Form State
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('admin123');
  const [twoFactorType, setTwoFactorType] = useState('Authenticator App');
  const [authCode, setAuthCode] = useState('123 456');

  // Register Form State
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Status & Error
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (authModalMode) {
      setMode(authModalMode);
    }
    setError(null);
    setSuccessMsg(null);
  }, [authModalMode, isLoginModalOpen]);

  if (!isLoginModalOpen) return null;

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please provide both username and password.');
      return;
    }

    if (username.trim().toLowerCase() === 'appuser' || username.trim().toLowerCase() === 'client@imageproc.ai') {
      setError('App users cannot log in directly. External applications are provisioned inside the dashboard. Please log in as an Admin or Researcher.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await signIn({ username: username.trim(), password: password.trim(), twoFactorCode: authCode });
      if (!res.success) {
        setError(res.error || 'Invalid credentials. Try admin / admin123');
      } else {
        setActiveTab('dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to authenticate');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regUsername.trim() || !regEmail.trim() || !regPassword.trim()) {
      setError('All fields are required to register.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await register({
        username: regUsername.trim(),
        email: regEmail.trim(),
        password: regPassword,
      });
      if (!res.success) {
        setError(res.error || 'Registration failed. Try a different username.');
      } else {
        setSuccessMsg('Account registered successfully! Redirecting...');
        setTimeout(() => {
          setActiveTab('dashboard');
        }, 500);
      }
    } catch (err: any) {
      setError(err.message || 'Registration error');
    } finally {
      setLoading(false);
    }
  };

  const fillQuickDemo = () => {
    setUsername('admin');
    setPassword('admin123');
    setAuthCode('123 456');
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="relative w-full max-w-md flex flex-col items-center">
        {/* Top Purple Gear Emblem (matching screenshot) */}
        <div className="mb-4 relative flex items-center justify-center">
          <div className="w-16 h-16 rounded-2xl bg-[#4f46e5] shadow-lg shadow-indigo-500/30 flex items-center justify-center p-2 text-white">
            <svg
              className="w-12 h-12"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              {/* Gear Outer Rim */}
              <path d="M12 15.5A3.5 3.5 0 0 1 8.5 12 3.5 3.5 0 0 1 12 8.5a3.5 3.5 0 0 1 3.5 3.5 3.5 3.5 0 0 1-3.5 3.5m7.43-2.53c.04-.32.07-.64.07-.97 0-.33-.03-.66-.07-1l2.11-1.63c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.31-.61-.22l-2.49 1c-.52-.39-1.06-.73-1.69-.98l-.37-2.65A.506.506 0 0 0 14 2h-4c-.25 0-.46.18-.5.42l-.37 2.65c-.63.25-1.17.59-1.69.98l-2.49-1c-.22-.09-.49 0-.61.22l-2 3.46c-.13.22-.07.49.12.64L4.57 11c-.04.34-.07.67-.07 1 0 .33.03.65.07.97l-2.11 1.66c-.19.15-.25.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1.01c.52.4 1.06.74 1.69.99l.37 2.65c.04.24.25.42.5.42h4c.25 0 .46-.18.5-.42l.37-2.65c.63-.26 1.17-.59 1.69-.99l2.49 1.01c.22.08.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.66Z" />
            </svg>
            {/* Centered T/A Letter inside the gear */}
            <span className="absolute font-black text-xl text-white font-mono">T</span>
          </div>
        </div>

        {/* Clean White Card */}
        <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden">
          {/* Close button */}
          <div className="absolute top-4 right-4">
            <button
              onClick={closeLoginModal}
              className="p-1 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-7 sm:p-8 space-y-6">
            {/* Header Title */}
            <div className="text-center space-y-1">
              <h2 className="text-xl sm:text-2xl font-normal text-slate-800 dark:text-white tracking-tight">
                {mode === 'signin' ? 'Sign in to Teleport' : 'Register for Teleport'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {mode === 'signin'
                  ? 'Access your AdaptiveAI cloud scheduler dashboard'
                  : 'Create an account to manage datacenter workloads'}
              </p>
            </div>

            {/* Error / Success Feedback */}
            {error && (
              <div className="p-3 rounded-lg text-xs font-mono bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {successMsg && (
              <div className="p-3 rounded-lg text-xs font-mono bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* =======================
                SIGN IN FORM
                ======================= */}
            {mode === 'signin' ? (
              <form onSubmit={handleSignIn} className="space-y-4">
                {/* USERNAME */}
                <div className="space-y-1.5 text-left">
                  <label className="block text-[11px] font-bold font-sans uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    USERNAME
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Username"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#4f46e5] focus:border-[#4f46e5] transition-all"
                  />
                </div>

                {/* PASSWORD */}
                <div className="space-y-1.5 text-left">
                  <label className="block text-[11px] font-bold font-sans uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    PASSWORD
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#4f46e5] focus:border-[#4f46e5] transition-all"
                  />
                </div>

                {/* TWO-FACTOR ROW (matching screenshot exactly) */}
                <div className="grid grid-cols-2 gap-3 text-left">
                  {/* TWO-FACTOR TYPE */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] sm:text-[11px] font-bold font-sans uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
                      TWO-FACTOR TYPE
                    </label>
                    <select
                      value={twoFactorType}
                      onChange={(e) => setTwoFactorType(e.target.value)}
                      className="w-full px-2.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-[#4f46e5] focus:border-[#4f46e5] transition-all"
                    >
                      <option value="Authenticator App">Authenticator App</option>
                      <option value="Hardware Key">Hardware Key</option>
                      <option value="Email OTP">Email OTP</option>
                      <option value="Recovery Code">Recovery Code</option>
                    </select>
                  </div>

                  {/* AUTHENTICATOR CODE */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] sm:text-[11px] font-bold font-sans uppercase tracking-wider text-slate-700 dark:text-slate-300 truncate">
                      AUTHENTICATOR CODE
                    </label>
                    <input
                      type="text"
                      value={authCode}
                      onChange={(e) => setAuthCode(e.target.value)}
                      placeholder="123 456"
                      className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-[#4f46e5] focus:border-[#4f46e5] transition-all"
                    />
                  </div>
                </div>

                {/* SIGN IN BUTTON (vibrant purple from screenshot) */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold font-sans tracking-wider uppercase text-xs sm:text-sm shadow-md shadow-indigo-500/20 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                  style={{ color: '#ffffff' }}
                >
                  <span className="text-white font-bold tracking-wider">{loading ? 'AUTHENTICATING...' : 'SIGN IN'}</span>
                  {!loading && <ArrowRight className="w-4 h-4 text-white" />}
                </button>
              </form>
            ) : (
              /* =======================
                  REGISTER FORM
                  ======================= */
              <form onSubmit={handleRegister} className="space-y-4">
                {/* USERNAME */}
                <div className="space-y-1.5 text-left">
                  <label className="block text-[11px] font-bold font-sans uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    USERNAME
                  </label>
                  <input
                    type="text"
                    required
                    value={regUsername}
                    onChange={(e) => setRegUsername(e.target.value)}
                    placeholder="Choose username"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#4f46e5] focus:border-[#4f46e5]"
                  />
                </div>

                {/* EMAIL */}
                <div className="space-y-1.5 text-left">
                  <label className="block text-[11px] font-bold font-sans uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    EMAIL ADDRESS
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="user@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#4f46e5] focus:border-[#4f46e5]"
                  />
                </div>

                {/* PASSWORD */}
                <div className="space-y-1.5 text-left">
                  <label className="block text-[11px] font-bold font-sans uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    PASSWORD
                  </label>
                  <input
                    type="password"
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create secure password"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#4f46e5] focus:border-[#4f46e5]"
                  />
                </div>

                {/* CONFIRM PASSWORD */}
                <div className="space-y-1.5 text-left">
                  <label className="block text-[11px] font-bold font-sans uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    CONFIRM PASSWORD
                  </label>
                  <input
                    type="password"
                    required
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#4f46e5] focus:border-[#4f46e5]"
                  />
                </div>

                {/* REGISTER BUTTON */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 py-3 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold font-sans tracking-wider uppercase text-xs sm:text-sm shadow-md shadow-indigo-500/20 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                  style={{ color: '#ffffff' }}
                >
                  <span className="text-white font-bold tracking-wider">{loading ? 'CREATING ACCOUNT...' : 'CREATE ACCOUNT'}</span>
                  {!loading && <ArrowRight className="w-4 h-4 text-white" />}
                </button>
              </form>
            )}

            {/* Quick Demo Autofill & Switch Mode */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2.5 text-center">
              {mode === 'signin' ? (
                <div className="flex items-center justify-between text-xs font-mono">
                  <button
                    type="button"
                    onClick={fillQuickDemo}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Quick Fill Demo (admin)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError(null);
                    }}
                    className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-semibold transition-colors"
                  >
                    Need an account? <span className="text-[#4f46e5] underline">Register</span>
                  </button>
                </div>
              ) : (
                <div className="text-center text-xs font-mono">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError(null);
                    }}
                    className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-semibold transition-colors"
                  >
                    Already have an account? <span className="text-[#4f46e5] underline">Sign in</span>
                  </button>
                </div>
              )}

              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-sans mt-1">
                Once logged in to the dashboard, you can register and manage external application API keys.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
